"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import { useAuthContext } from "@/context/AuthContext";
import FormField from "@/components/ui/FormField";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { messageForApiError } from "@/lib/api";

export default function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { setSession } = useAuthContext();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await authService.register({
        firstName,
        lastName,
        email,
        password,
        phone: phone || undefined,
      });

      setSession(response.token, response.user);
      router.replace("/student/dashboard");
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
      <section className="hidden overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5548d8] via-[#7065e8] to-[#897df0] p-10 text-white shadow-xl shadow-indigo-900/10 lg:block">
        <div className="flex min-h-[34rem] flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">
              A space to keep growing
            </span>
            <h1 className="mt-6 max-w-md text-4xl font-bold leading-tight">
              Make learning a habit that works for you.
            </h1>
            <p className="mt-4 max-w-md leading-7 text-white/80">
              Save your progress, build confidence through practice, and get
              support when a concept needs another explanation.
            </p>
          </div>
          <div className="space-y-3">
            {["Focused lessons", "Practice with feedback", "AI learning support"].map(
              (item) => (
                <p key={item} className="flex items-center gap-3 text-sm text-white/90">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
                    ✓
                  </span>
                  {item}
                </p>
              ),
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-xl rounded-[1.75rem] border border-[var(--border)] bg-white p-6 shadow-sm sm:p-9">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-lg font-bold text-[var(--brand)]">
          Q
        </span>
        <h1 className="mt-5 text-2xl font-bold text-[var(--text-primary)]">
          Create your student account
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Set up your account and start learning at your own pace.
        </p>

        {error && (
          <div className="mt-5">
            <Alert>{error}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="First name"
              id="firstName"
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
            />
            <FormField
              label="Last name"
              id="lastName"
              autoComplete="family-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              required
            />
          </div>

          <FormField
            label="Email"
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <FormField
            label="Phone (optional)"
            id="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
          <FormField
            label="Password"
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
          />
          <FormField
            label="Confirm password"
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            minLength={6}
          />
          <Button
            type="submit"
            disabled={loading}
            loading={loading}
            variant="danger"
            className="w-full"
          >
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[var(--brand)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
