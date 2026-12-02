"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Button from "../ui/Button";
import { useAuthContext } from "@/context/AuthContext";

const linkClass = (active: boolean) =>
  `rounded-md px-2 py-1 text-sm font-medium transition-colors ${
    active
      ? "text-[var(--brand)]"
      : "text-[var(--text-secondary)] hover:text-[var(--brand)]"
  }`;

const Navbar = () => {
  const { user, logout, isLoading } = useAuthContext();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:h-16 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0 lg:px-8"
      >
        <Link
          href={user?.role === "admin" ? "/admin/dashboard" : user ? "/student/dashboard" : "/"}
          className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand)] text-sm font-bold text-white">
            Q
          </span>
          QuizApp
        </Link>

        {user && (
          <div className="order-3 flex w-full items-center justify-center gap-1 overflow-x-auto whitespace-nowrap sm:order-none sm:w-auto">
            <Link
              href={`/${user.role}/dashboard`}
              aria-current={pathname === `/${user.role}/dashboard` ? "page" : undefined}
              className={linkClass(pathname === `/${user.role}/dashboard`)}
            >
              Home
            </Link>
            <Link
              href={`/${user.role}/lessons`}
              aria-current={pathname.startsWith(`/${user.role}/lessons`) ? "page" : undefined}
              className={linkClass(pathname.startsWith(`/${user.role}/lessons`))}
            >
              Lessons
            </Link>
            {user.role === "student" && (
              <>
                <Link
                  href="/student/attempts"
                  aria-current={pathname.startsWith("/student/attempts") ? "page" : undefined}
                  className={linkClass(pathname.startsWith("/student/attempts"))}
                >
                  History
                </Link>
                <Link
                  href="/student/performance"
                  aria-current={
                    pathname.startsWith("/student/performance") ||
                    pathname.startsWith("/student/practice")
                      ? "page"
                      : undefined
                  }
                  className={linkClass(
                    pathname.startsWith("/student/performance") ||
                      pathname.startsWith("/student/practice"),
                  )}
                >
                  Progress
                </Link>
              </>
            )}
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-3 sm:ml-0">
          {!isLoading && user ? (
            <>
              <span className="hidden text-sm font-medium text-[var(--text-secondary)] sm:inline">
                {user.name}
              </span>
              <Button variant="outline" size="sm" onClick={logout}>
                Sign out
              </Button>
            </>
          ) : !isLoading ? (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--brand)]"
              >
                Sign in
              </Link>
              <Button as="link" href="/register" variant="danger" size="sm">
                Create account
              </Button>
            </>
          ) : null}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
