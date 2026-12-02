"use client";

import { useEffect, useState, type FormEvent } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FormField from "@/components/ui/FormField";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { useAuthContext } from "@/context/AuthContext";
import { messageForApiError } from "@/lib/api";
import { authService } from "@/services/authService";
import type { User } from "@/types/auth";

export default function ProfilePage() {
  const { token, setSession } = useAuthContext();
  const [profile, setProfile] = useState<User | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await authService.getCurrentUser();
        if (!active) return;
        setProfile(response.user);
        setFirstName(response.user.firstName);
        setLastName(response.user.lastName);
        setPhone(response.user.phone ?? "");
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    const normalizedPhone = phone.trim();
    if (!normalizedFirstName || !normalizedLastName) {
      setError("First and last name are required.");
      return;
    }

    setSaving(true);
    try {
      const response = await authService.updateCurrentUser({
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        phone: normalizedPhone,
      });
      setProfile(response.user);
      setFirstName(response.user.firstName);
      setLastName(response.user.lastName);
      setPhone(response.user.phone ?? "");
      if (token) setSession(token, response.user);
      setSuccess("Your profile has been updated.");
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer>
      <header className="mb-7">
        <p className="text-sm font-semibold text-[var(--brand)]">
          Account settings
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          My profile
        </h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Manage the personal details connected to your account.
        </p>
      </header>

      {loading && <LoadingSpinner title="Loading your profile..." />}
      {!loading && error && !profile && <Alert>{error}</Alert>}

      {!loading && profile && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.7fr)]">
          <Card>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Personal information
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Your email and account role are managed by the platform.
            </p>
            {error && (
              <div className="mt-5">
                <Alert>{error}</Alert>
              </div>
            )}
            {success && (
              <div className="mt-5">
                <Alert variant="success">{success}</Alert>
              </div>
            )}
            <form onSubmit={(event) => void saveProfile(event)} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="First name"
                  id="profile-first-name"
                  autoComplete="given-name"
                  maxLength={100}
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  required
                />
                <FormField
                  label="Last name"
                  id="profile-last-name"
                  autoComplete="family-name"
                  maxLength={100}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  required
                />
              </div>
              <FormField
                label="Email"
                id="profile-email"
                type="email"
                value={profile.email}
                disabled
                hint="Contact an administrator if this email needs to change."
              />
              <FormField
                label="Phone"
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                hint="Optional · up to 20 characters."
              />
              <div className="pt-2">
                <Button type="submit" loading={saving}>
                  Save changes
                </Button>
              </div>
            </form>
          </Card>

          <Card className="h-fit">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-lg font-bold text-[var(--brand)]">
              {`${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`.toUpperCase()}
            </div>
            <h2 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
              {profile.firstName} {profile.lastName}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {profile.email}
            </p>
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Account type
              </p>
              <p className="mt-1 text-sm font-medium capitalize text-[var(--text-primary)]">
                {profile.role}
              </p>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Member since
              </p>
              <p className="mt-1 text-sm text-[var(--text-primary)]">
                {new Date(profile.createdAt).toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}
