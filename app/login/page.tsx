"use client";

import { useState } from "react";
import Link from "next/link";
import { authService } from "@/services/authService";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { useAuthContext } from "@/context/AuthContext";
import FormField from "@/components/ui/FormField";
import Alert from "@/components/ui/Alert";
import { apiMode, messageForApiError } from "@/lib/api";
import { useEffect } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { setSession } = useAuthContext();

  useEffect(() => {
    if (window.location.search.includes("reason=session-expired")) {
      setError("Your session expired. Please sign in again.");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await authService.login({ email, password });
      setSession(response.token, response.user);

      if (response.user.role === "admin") {
        router.replace("/admin/dashboard");
      } else {
        router.replace("/student/dashboard");
      }
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
      <section className="hidden overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5548d8] via-[#7065e8] to-[#897df0] p-10 text-white shadow-xl shadow-indigo-900/10 lg:block">
        <div className="flex h-full min-h-[32rem] flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              Your next learning session starts here
            </span>
            <h1 className="mt-8 max-w-lg text-4xl font-bold leading-tight">
              Small steps today. Stronger knowledge tomorrow.
            </h1>
            <p className="mt-4 max-w-md leading-7 text-white/80">
              Pick up where you left off, practice what you have learned, and
              get clear feedback along the way.
            </p>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
            <p className="text-sm font-semibold">Inside your workspace</p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs text-white/80">
              <span className="rounded-xl bg-white/10 p-3">Lessons</span>
              <span className="rounded-xl bg-white/10 p-3">Practice</span>
              <span className="rounded-xl bg-white/10 p-3">AI support</span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-md">
        <div className="rounded-[1.75rem] border border-[var(--border)] bg-white p-6 shadow-sm sm:p-9">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-lg font-bold text-[var(--brand)]">
            Q
          </span>
          <h1 className="mt-5 text-2xl font-bold text-[var(--text-primary)]">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign in to continue your learning journey.
          </p>

          {error && (
            <div className="mt-5">
              <Alert>{error}</Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormField
              label="Email"
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
            <FormField
              label="Password"
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <Button
              type="submit"
              variant="danger"
              className="w-full"
              loading={loading}
            >
              Sign in
            </Button>
          </form>

          {apiMode === "mock" && process.env.NODE_ENV !== "production" && (
            <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-[var(--text-secondary)]">
              <p className="font-semibold">Mock accounts (password: Learn123!)</p>
              <button
                type="button"
                onClick={() => setEmail("student@demo.quiz")}
                className="mt-2 block text-blue-700 underline"
              >
                Use student@demo.quiz
              </button>
              <button
                type="button"
                onClick={() => setEmail("admin@demo.quiz")}
                className="mt-1 block text-blue-700 underline"
              >
                Use admin@demo.quiz
              </button>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-[var(--brand)] underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
