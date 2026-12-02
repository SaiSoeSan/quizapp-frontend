"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";
import { useAuthContext } from "@/context/AuthContext";

type IconName =
  | "dashboard"
  | "lessons"
  | "practice"
  | "history"
  | "progress"
  | "users"
  | "profile";

type NavigationItem = { label: string; href: string; icon: IconName };

const iconContents: Record<IconName, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  lessons: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z" />
      <path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M8 7h8M8 10h7" />
    </>
  ),
  practice: (
    <>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8zM5 2l.7 2.3L8 5l-2.3.7L5 8l-.7-2.3L2 5l2.3-.7z" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  progress: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 6-7" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </>
  ),
};

function NavigationIcon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {iconContents[name]}
    </svg>
  );
}

const publicPaths = new Set(["/", "/login", "/register"]);

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, isLoading, logout } = useAuthContext();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState("");

  if (isLoading || !user || publicPaths.has(pathname)) {
    return (
      <>
        <Navbar />
        <main className="min-h-[calc(100vh-4rem)]">{children}</main>
      </>
    );
  }

  const navigation: NavigationItem[] =
    user.role === "admin"
      ? [
          { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
          { label: "Lessons", href: "/admin/lessons", icon: "lessons" },
          { label: "Students", href: "/admin/users", icon: "users" },
          { label: "Study assistant", href: "/admin/study-assistant", icon: "practice" },
          { label: "Profile", href: "/admin/profile", icon: "profile" },
        ]
      : [
          { label: "Dashboard", href: "/student/dashboard", icon: "dashboard" },
          { label: "My lessons", href: "/student/lessons", icon: "lessons" },
          { label: "AI quiz practice", href: "/student/practice", icon: "practice" },
          { label: "Study assistant", href: "/student/study-assistant", icon: "practice" },
          { label: "Attempt history", href: "/student/attempts", icon: "history" },
          { label: "My progress", href: "/student/performance", icon: "progress" },
          { label: "Profile", href: "/student/profile", icon: "profile" },
        ];

  const openAssistant = () => {
    window.dispatchEvent(new Event("quizapp:open-ai-chat"));
    setMobileMenuOpen(false);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) {
      router.push("/student/lessons");
      return;
    }
    router.push(`/student/lessons?search=${encodeURIComponent(query)}`);
  };

  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Dismiss navigation overlay"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/35 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[var(--border)] bg-[var(--surface)] px-5 py-6 transition-transform md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-9 flex items-start justify-between gap-2">
          <Link
            href={`/${user.role}/dashboard`}
            className="flex items-center gap-3"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-sm">
              <svg
                aria-hidden="true"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
              >
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z" />
                <path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M8 7h8M8 10h6" />
              </svg>
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight text-[var(--text-primary)]">
                QuizApp
              </span>
              <span className="block text-xs text-[var(--text-muted)]">
                Learn at your pace
              </span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-slate-100 md:hidden"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
          Workspace
        </p>
        <nav aria-label="Workspace navigation" className="space-y-1">
          {navigation.map((item) => {
            const active =
              "href" in item
                ? pathname === item.href
                  ? true
                  : item.href !== `/${user.role}/dashboard` &&
                    pathname.startsWith(`${item.href}/`)
                : false;
            const className = `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition ${
              active
                ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                : "text-[var(--text-secondary)] hover:bg-slate-50 hover:text-[var(--text-primary)]"
            }`;

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={className}
                onClick={() => setMobileMenuOpen(false)}
              >
                <NavigationIcon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Need a hand?
          </p>
          <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
            Ask your study assistant to explain a learning concept.
          </p>
          <button
            type="button"
            onClick={openAssistant}
            className="mt-3 text-sm font-semibold text-[var(--brand)] hover:underline"
          >
            Ask the assistant
          </button>
        </div>
      </aside>

      <div className="min-h-screen md:ml-72">
        <header className="sticky top-0 z-20 flex min-h-16 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] md:hidden"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {user.role === "student" && (
            <form onSubmit={handleSearch} className="hidden max-w-md flex-1 sm:block">
              <label className="relative block">
                <span className="sr-only">Search lessons</span>
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path strokeLinecap="round" d="m20 20-4-4" />
                </svg>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search lessons and topics"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--brand)]"
                />
              </label>
            </form>
          )}

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {user.name}
              </p>
              <p className="text-xs capitalize text-[var(--text-muted)]">
                {user.role} workspace
              </p>
            </div>
            <Link
              href={`/${user.role}/profile`}
              aria-label="Open profile"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand-soft)] text-sm font-bold text-[var(--brand)]"
            >
              {initials}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-slate-100 hover:text-[var(--text-primary)]"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="min-h-[calc(100vh-4rem)]">{children}</main>
      </div>
    </div>
  );
}
