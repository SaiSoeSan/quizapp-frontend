"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError, toApiError } from "@/lib/api";
import { attemptService } from "@/services/attemptService";
import { lessonService } from "@/services/lessonService";
import type { AttemptSummary, LessonSummary } from "@/types/lesson";
import type { AttemptListData } from "@/types/lessonAttempt";

const pageSize = 20;

const formatDate = (date: string) => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(parsed);
};

const attemptHref = (attempt: AttemptSummary) =>
  attempt.status === "completed"
    ? `/student/attempts/${attempt.id}/result`
    : `/student/attempts/${attempt.id}`;

export default function StudentAttemptHistoryPage() {
  const [history, setHistory] = useState<AttemptListData | null>(null);
  const [lessonTitles, setLessonTitles] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lessonWarning, setLessonWarning] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await attemptService.list(page, pageSize);
        if (!active) return;
        setHistory(result);

        try {
          const lessons: LessonSummary[] = await lessonService.listPublished();
          if (!active) return;
          setLessonTitles(
            Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson.title])),
          );
          setLessonWarning(null);
        } catch (lessonError) {
          const status = toApiError(lessonError).status;
          if (status === 401 || status === 403) throw lessonError;
          setLessonTitles({});
          setLessonWarning(
            "Some lesson names are unavailable. Your attempt history is still shown.",
          );
        }
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadHistory();
    return () => {
      active = false;
    };
  }, [page, reloadCount]);

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading your attempts..." />
      </PageContainer>
    );
  }

  if (error || !history) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{error || "Your attempt history could not be loaded."}</Alert>
          <Button
            variant="outline"
            onClick={() => {
              setLoading(true);
              setReloadCount((count) => count + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </PageContainer>
    );
  }

  const { attempts, pagination } = history;

  return (
    <PageContainer>
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Student workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
          Attempt history
        </h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Review completed practice and continue attempts in progress.
        </p>
      </header>

      {lessonWarning && (
        <div className="mb-5">
          <Alert variant="info">{lessonWarning}</Alert>
        </div>
      )}

      {attempts.length === 0 ? (
        <EmptyState
          title="No attempts yet"
          description="Start a published lesson and your practice history will appear here."
          action={
            <Button as="link" href="/student/lessons">
              Browse lessons
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {attempts.map((attempt) => {
              const percentage =
                attempt.totalQuestions > 0
                  ? Math.round((attempt.score / attempt.totalQuestions) * 100)
                  : 0;
              return (
                <Link
                  key={attempt.id}
                  href={attemptHref(attempt)}
                  className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
                >
                  <Card className="transition-colors hover:border-[var(--brand)]">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-semibold text-[var(--text-primary)]">
                          {lessonTitles[attempt.lessonId] ||
                            `Lesson ${attempt.lessonId}`}
                        </h2>
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {formatDate(attempt.startedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {attempt.status === "completed" ? (
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
                            {percentage}% score
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900">
                            In progress
                          </span>
                        )}
                        <span className="text-sm font-medium text-[var(--brand)]">
                          {attempt.status === "completed"
                            ? "View result"
                            : "Continue"}
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          <nav
            aria-label="Attempt history pages"
            className="mt-6 flex items-center justify-between gap-4"
          >
            <p className="text-sm text-[var(--text-secondary)]">
              Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={pagination.page <= 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => current + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
    </PageContainer>
  );
}
