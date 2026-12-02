"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { useAuthContext } from "@/context/AuthContext";
import { messageForApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { AdminLessonSummary } from "@/types/lesson";
import type { AdminLessonAnalytics } from "@/types/adminAnalytics";

type LessonInsight = {
  lesson: AdminLessonSummary;
  analytics: AdminLessonAnalytics;
};

function MetricCard({
  label,
  value,
  note,
  dotClass,
}: {
  label: string;
  value: string;
  note: string;
  dotClass: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
            {value}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{note}</p>
        </div>
        <span className={`mt-1 h-2.5 w-2.5 rounded-full ${dotClass}`} />
      </div>
    </Card>
  );
}

export default function AdminDashboard() {
  const { user } = useAuthContext();
  const [insights, setInsights] = useState<LessonInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      try {
        const lessons = await lessonService.listAdmin();
        const lessonInsights = await Promise.all(
          lessons.map(async (lesson) => ({
            lesson,
            analytics: await lessonService.getAdminLessonAnalytics(lesson.id),
          })),
        );
        if (active) setInsights(lessonInsights);
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadOverview();
    return () => {
      active = false;
    };
  }, [reloadCount]);

  const totals = useMemo(() => {
    const started = insights.reduce(
      (total, item) => total + item.analytics.attempts.started,
      0,
    );
    const completed = insights.reduce(
      (total, item) => total + item.analytics.attempts.completed,
      0,
    );
    const weightedScore = insights.reduce(
      (total, item) =>
        total +
        item.analytics.averageScore * item.analytics.attempts.completed,
      0,
    );
    return {
      started,
      completed,
      averageScore: completed > 0 ? weightedScore / completed : null,
    };
  }, [insights]);
  const topLessons = useMemo(
    () =>
      [...insights]
        .sort(
          (left, right) =>
            right.analytics.attempts.completed -
            left.analytics.attempts.completed,
        )
        .slice(0, 5),
    [insights],
  );
  const maxCompletions = Math.max(
    1,
    ...topLessons.map((item) => item.analytics.attempts.completed),
  );
  const publishedCount = insights.filter(
    (item) => item.lesson.status === "published",
  ).length;

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading workspace overview..." />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--brand)]">
            Admin workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Welcome{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            Manage learning content and review student progress.
          </p>
        </div>
        <Button as="link" href="/admin/lessons/create" variant="danger">
          Create a lesson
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

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Platform overview">
        <MetricCard
          label="Total lessons"
          value={String(insights.length)}
          note="Draft and published"
          dotClass="bg-violet-500"
        />
        <MetricCard
          label="Published lessons"
          value={String(publishedCount)}
          note="Visible to students"
          dotClass="bg-emerald-500"
        />
        <MetricCard
          label="Attempts started"
          value={String(totals.started)}
          note="Across all lessons"
          dotClass="bg-sky-500"
        />
        <MetricCard
          label="Average score"
          value={
            totals.averageScore === null
              ? "—"
              : `${Math.round(totals.averageScore * 100)}%`
          }
          note={`${totals.completed} completed attempts`}
          dotClass="bg-amber-500"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
        <section className="min-w-0">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Lesson activity
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Completed attempts by lesson. Analytics are aggregated and do not
              include student identities.
            </p>
          </div>
          <Card className="space-y-5">
            {topLessons.length === 0 ? (
              <EmptyState
                title="No lessons to analyze yet"
                description="Create a lesson and publish it to start collecting learning activity."
                action={
                  <Button as="link" href="/admin/lessons/create">
                    Create a lesson
                  </Button>
                }
              />
            ) : (
              topLessons.map(({ lesson, analytics }) => (
                <div key={lesson.id}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <Link
                      href={`/admin/lessons/${lesson.id}/analytics`}
                      className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--brand)]"
                    >
                      {lesson.title}
                    </Link>
                    <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                      {analytics.attempts.completed} completed
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${lesson.title} completed attempts`}
                    aria-valuemin={0}
                    aria-valuemax={maxCompletions}
                    aria-valuenow={analytics.attempts.completed}
                    className="h-2.5 overflow-hidden rounded-full bg-[var(--brand-soft)]"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--brand)] transition-all"
                      style={{
                        width: `${(analytics.attempts.completed / maxCompletions) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </Card>
        </section>

        <section className="min-w-0">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Content workspace
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create lessons and prepare questions with AI assistance.
            </p>
          </div>
          <Card className="space-y-4">
            <Link
              href="/admin/lessons"
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] p-4 transition hover:border-[var(--brand)]/40 hover:bg-[var(--background)]"
            >
              <span>
                <span className="block font-semibold text-[var(--text-primary)]">
                  Manage lessons
                </span>
                <span className="mt-1 block text-sm text-[var(--text-secondary)]">
                  Review drafts, questions, and publishing.
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-[var(--brand)]">→</span>
            </Link>
            <Link
              href="/admin/users"
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] p-4 transition hover:border-[var(--brand)]/40 hover:bg-[var(--background)]"
            >
              <span>
                <span className="block font-semibold text-[var(--text-primary)]">
                  Manage students
                </span>
                <span className="mt-1 block text-sm text-[var(--text-secondary)]">
                  View and manage student accounts.
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-[var(--brand)]">→</span>
            </Link>
            <Link
              href="/admin/attempts"
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] p-4 transition hover:border-[var(--brand)]/40 hover:bg-[var(--background)]"
            >
              <span>
                <span className="block font-semibold text-[var(--text-primary)]">
                  Attempt overview
                </span>
                <span className="mt-1 block text-sm text-[var(--text-secondary)]">
                  Review submitted attempts and lesson summaries.
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-[var(--brand)]">→</span>
            </Link>
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}
