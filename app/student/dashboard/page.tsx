"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { useAuthContext } from "@/context/AuthContext";
import { messageForApiError } from "@/lib/api";
import { attemptService } from "@/services/attemptService";
import { lessonService } from "@/services/lessonService";
import type { AttemptSummary, LessonSummary } from "@/types/lesson";
import type { AttemptListData } from "@/types/lessonAttempt";

const formatPercent = (value: number) => `${Math.round(value)}%`;
const EMPTY_ATTEMPTS: AttemptSummary[] = [];

function StatCard({
  label,
  value,
  caption,
  accent,
}: {
  label: string;
  value: string;
  caption: string;
  accent: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {value}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{caption}</p>
        </div>
        <span className={`h-2.5 w-2.5 rounded-full ${accent}`} />
      </div>
    </Card>
  );
}

export default function StudentDashboard() {
  const { user } = useAuthContext();
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [attemptData, setAttemptData] = useState<AttemptListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const [lessonResult, attemptResult] = await Promise.all([
          lessonService.listPublished(),
          attemptService.list(1, 20),
        ]);
        if (active) {
          setLessons(lessonResult);
          setAttemptData(attemptResult);
        }
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [reloadCount]);

  const recentAttempts = attemptData?.attempts ?? EMPTY_ATTEMPTS;
  const completedAttempts = useMemo(
    () => recentAttempts.filter((attempt) => attempt.status === "completed"),
    [recentAttempts],
  );
  const averageScore = useMemo(() => {
    const scored = completedAttempts.filter(
      (attempt) => attempt.totalQuestions > 0,
    );
    if (scored.length === 0) return null;
    return (
      scored.reduce(
        (total, attempt) =>
          total + (attempt.score / attempt.totalQuestions) * 100,
        0,
      ) / scored.length
    );
  }, [completedAttempts]);
  const inProgressAttempt = recentAttempts.find(
    (attempt) => attempt.status === "in_progress",
  );
  const featuredLesson =
    lessons.find((lesson) => lesson.id === inProgressAttempt?.lessonId) ??
    lessons[0];
  const featuredHref = inProgressAttempt
    ? `/student/attempts/${inProgressAttempt.id}`
    : featuredLesson
      ? `/student/lessons/${featuredLesson.id}`
      : "/student/lessons";

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Preparing your learning dashboard..." />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--brand)]">
            Student workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            Pick up where you left off and keep your learning moving.
          </p>
        </div>
        <Button as="link" href="/student/lessons" variant="outline">
          Browse all lessons
        </Button>
      </header>

      {error && (
        <div className="space-y-3">
          <Alert>{error}</Alert>
          <Button
            variant="outline"
            onClick={() => {
              setError(null);
              setLoading(true);
              setReloadCount((count) => count + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}

      <section className="overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#5548d8] via-[#7165e7] to-[#8478ef] p-6 text-white shadow-lg shadow-indigo-900/10 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-white/75">
              YOUR LEARNING, ONE STEP AT A TIME
            </p>
            <h2 className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">
              {inProgressAttempt
                ? "You have a lesson waiting for you."
                : "Ready to learn something new?"}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
              {featuredLesson
                ? `${featuredLesson.title} is a great place to continue. Learn the material, then practice with feedback.`
                : "Explore your lesson library to find a topic and start learning."}
            </p>
            <Button
              as="link"
              href={featuredHref}
              variant="outline"
              className="mt-5 border-white/30 bg-white text-[var(--brand)] hover:bg-white/90"
            >
              {inProgressAttempt ? "Continue learning" : "Explore lessons"}
            </Button>
          </div>
          <div className="hidden h-36 w-36 items-center justify-center rounded-full border border-white/20 bg-white/10 sm:flex">
            <svg
              aria-hidden="true"
              className="h-16 w-16 text-white"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.3"
              viewBox="0 0 64 64"
            >
              <path d="M12 17a6 6 0 0 1 6-6h34v42H18a6 6 0 0 0-6 6z" />
              <path d="M12 17v42a6 6 0 0 1 6-6h34M22 22h20M22 30h16" />
              <path d="m43 38 3 3 6-7" />
            </svg>
          </div>
        </div>
      </section>

      <section aria-label="Learning overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Available lessons"
          value={String(lessons.length)}
          caption="Published in your library"
          accent="bg-violet-500"
        />
        <StatCard
          label="Attempts recorded"
          value={String(attemptData?.pagination.total ?? 0)}
          caption="Saved to your history"
          accent="bg-sky-500"
        />
        <StatCard
          label="Completed recently"
          value={String(completedAttempts.length)}
          caption="From your latest 20 attempts"
          accent="bg-emerald-500"
        />
        <StatCard
          label="Recent average"
          value={averageScore === null ? "—" : formatPercent(averageScore)}
          caption="Across completed attempts shown"
          accent="bg-amber-500"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                Recent learning
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Your latest saved lesson attempts.
              </p>
            </div>
            <Link
              href="/student/attempts"
              className="text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              View history
            </Link>
          </div>
          <Card className="p-0">
            {recentAttempts.length === 0 ? (
              <div className="p-6">
                <p className="font-semibold text-[var(--text-primary)]">
                  Your learning history starts here
                </p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Start a lesson to save your first attempt.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {recentAttempts.slice(0, 4).map((attempt) => {
                  const lesson = lessons.find(
                    (item) => item.id === attempt.lessonId,
                  );
                  const complete = attempt.status === "completed";
                  return (
                    <li
                      key={attempt.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--text-primary)]">
                          {lesson?.title ?? `Lesson ${attempt.lessonId}`}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {complete ? "Completed" : "In progress"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {complete && attempt.totalQuestions > 0 && (
                          <span className="text-sm font-semibold text-[var(--text-secondary)]">
                            {formatPercent(
                              (attempt.score / attempt.totalQuestions) * 100,
                            )}
                          </span>
                        )}
                        <Link
                          href={`/student/attempts/${attempt.id}`}
                          className="text-sm font-semibold text-[var(--brand)] hover:underline"
                        >
                          {complete ? "Review" : "Continue"}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        <section className="min-w-0">
          <h2 className="mb-4 text-xl font-bold text-[var(--text-primary)]">
            Keep the momentum
          </h2>
          <Card className="border-[var(--brand)]/15 bg-white p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" />
              </svg>
            </span>
            <h3 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
              Practice with AI
            </h3>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              Generate a short quiz from a topic your performance analysis has
              identified for review.
            </p>
            <Button
              as="link"
              href="/student/practice"
              variant="danger"
              className="mt-5 w-full"
            >
              Open AI quiz practice
            </Button>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event("quizapp:open-ai-chat"))
              }
              className="mt-3 w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              Ask the study assistant
            </button>
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}
