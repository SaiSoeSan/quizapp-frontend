"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { AdminLessonQuestion } from "@/types/lesson";
import type {
  AdminLessonAnalytics,
  LessonQuestionAnalytics,
} from "@/types/adminAnalytics";

type SortKey = "position" | "accuracy" | "answered";
type SortDirection = "asc" | "desc";

interface AnalyticsRow {
  question: AdminLessonQuestion;
  stats: LessonQuestionAnalytics;
}

const percentage = (value: number) => `${Math.round(value * 100)}%`;

const SortButton = ({
  label,
  active,
  direction,
  onClick,
}: {
  label: string;
  active: boolean;
  direction: SortDirection;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="font-medium hover:text-[var(--text-primary)]"
  >
    {label}
    {active ? (direction === "asc" ? " ↑" : " ↓") : ""}
  </button>
);

export default function AdminLessonAnalyticsPage() {
  const { lessonId: rawLessonId } = useParams<{ lessonId: string }>();
  const lessonId = Number(rawLessonId);
  const [lessonTitle, setLessonTitle] = useState("");
  const [questions, setQuestions] = useState<AdminLessonQuestion[]>([]);
  const [analytics, setAnalytics] = useState<AdminLessonAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("position");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  useEffect(() => {
    let active = true;
    const loadAnalytics = async () => {
      if (!Number.isInteger(lessonId) || lessonId < 1) {
        setError("This lesson could not be found.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const [lesson, questionList, result] = await Promise.all([
          lessonService.getAdminById(lessonId),
          lessonService.listAdminQuestions(lessonId),
          lessonService.getAdminLessonAnalytics(lessonId),
        ]);
        if (active) {
          setLessonTitle(lesson.title);
          setQuestions(questionList);
          setAnalytics(result);
        }
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAnalytics();
    return () => {
      active = false;
    };
  }, [lessonId, reloadCount]);

  const rows = useMemo(() => {
    if (!analytics) return [];
    const questionById = new Map(questions.map((question) => [question.id, question]));
    const joined = analytics.questions.flatMap((stats) => {
      const question = questionById.get(stats.questionId);
      return question ? [{ question, stats }] : [];
    });

    return joined.sort((first, second) => {
      const keyOrder =
        sortKey === "position"
          ? first.question.position - second.question.position
          : sortKey === "accuracy"
            ? first.stats.accuracy - second.stats.accuracy
            : first.stats.answered - second.stats.answered;
      return (
        keyOrder * (sortDirection === "asc" ? 1 : -1) ||
        first.question.position - second.question.position
      );
    });
  }, [analytics, questions, sortDirection, sortKey]);

  const changeSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "answered" ? "desc" : "asc");
  };

  const renderDistribution = (row: AnalyticsRow) => {
    if (row.question.questionType === "free_text") {
      return (
        <span className="text-sm text-[var(--text-secondary)]">
          Not applicable to free-text questions
        </span>
      );
    }

    const counts = new Map(
      row.stats.optionDistribution.map(({ optionId, count }) => [
        optionId,
        count,
      ]),
    );
    const maxCount = Math.max(0, ...row.question.options.map(
      (option) => counts.get(option.id) ?? 0,
    ));

    if (maxCount === 0) {
      return (
        <span className="text-sm text-[var(--text-secondary)]">
          No option responses yet
        </span>
      );
    }

    return (
      <ul className="space-y-2">
        {row.question.options.map((option) => {
          const count = counts.get(option.id) ?? 0;
          const width = Math.round((count / maxCount) * 100);
          return (
            <li
              key={option.id}
              className="grid grid-cols-[minmax(5rem,1fr)_minmax(5rem,2fr)_2rem] items-center gap-2 text-xs"
            >
              <span className="truncate" title={option.optionText}>
                {option.optionText}
              </span>
              <span
                role="meter"
                aria-label={`${count} responses for ${option.optionText}`}
                aria-valuemin={0}
                aria-valuemax={maxCount}
                aria-valuenow={count}
                className="h-2 overflow-hidden rounded-full bg-slate-100"
              >
                <span
                  className="block h-full rounded-full bg-[var(--brand)]"
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="text-right tabular-nums">{count}</span>
            </li>
          );
        })}
      </ul>
    );
  };

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading lesson analytics..." />
      </PageContainer>
    );
  }

  if (error || !analytics) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{error || "Analytics could not be loaded."}</Alert>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => setReloadCount((count) => count + 1)}
            >
              Try again
            </Button>
            <Button
              as="link"
              href={`/admin/lessons/${lessonId}/questions`}
              variant="outline"
            >
              Back to questions
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const mostMissed = new Set(analytics.mostMissed);

  return (
    <PageContainer>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
            Admin workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
            Lesson analytics
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">{lessonTitle}</p>
        </div>
        <Button
          as="link"
          href={`/admin/lessons/${lessonId}/questions`}
          variant="outline"
        >
          Back to questions
        </Button>
      </header>

      <section
        aria-label="Lesson performance summary"
        className="mb-6 grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <p className="text-sm text-[var(--text-secondary)]">Attempts started</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {analytics.attempts.started}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--text-secondary)]">
            Attempts completed
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {analytics.attempts.completed}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--text-secondary)]">
            Average score on completed attempts
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {analytics.attempts.completed > 0
              ? percentage(analytics.averageScore)
              : "—"}
          </p>
        </Card>
      </section>

      <section aria-labelledby="question-analytics-heading">
        <div className="mb-3">
          <h2
            id="question-analytics-heading"
            className="text-xl font-semibold text-[var(--text-primary)]"
          >
            Per-question performance
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Aggregated responses only; no student-level data is shown.
          </p>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No question analytics yet"
            description="Question statistics will appear once this lesson has questions."
          />
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-sm text-[var(--text-secondary)]">
                <tr>
                  <th
                    scope="col"
                    aria-sort={
                      sortKey === "position"
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    className="px-4 py-3"
                  >
                    <SortButton
                      label="Question"
                      active={sortKey === "position"}
                      direction={sortDirection}
                      onClick={() => changeSort("position")}
                    />
                  </th>
                  <th
                    scope="col"
                    aria-sort={
                      sortKey === "answered"
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    className="px-4 py-3"
                  >
                    <SortButton
                      label="Answered"
                      active={sortKey === "answered"}
                      direction={sortDirection}
                      onClick={() => changeSort("answered")}
                    />
                  </th>
                  <th
                    scope="col"
                    aria-sort={
                      sortKey === "accuracy"
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    className="px-4 py-3"
                  >
                    <SortButton
                      label="Accuracy"
                      active={sortKey === "accuracy"}
                      direction={sortDirection}
                      onClick={() => changeSort("accuracy")}
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Option distribution
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map((row) => {
                  const isMostMissed = mostMissed.has(row.question.id);
                  const isLowAccuracy =
                    row.stats.answered > 0 && row.stats.accuracy < 0.6;
                  return (
                    <tr
                      key={row.question.id}
                      className={isMostMissed ? "bg-amber-50" : ""}
                    >
                      <th
                        scope="row"
                        className="max-w-md px-4 py-4 text-left align-top font-medium text-[var(--text-primary)]"
                      >
                        <span className="block">
                          {row.question.questionText}
                        </span>
                        {isMostMissed && (
                          <span className="mt-2 inline-block rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950">
                            Most missed
                          </span>
                        )}
                        {isLowAccuracy && (
                          <Link
                            href={`/admin/lessons/${lessonId}/questions?regenerate=${row.question.id}#question-${row.question.id}`}
                            className="mt-2 block text-sm font-medium text-[var(--brand)] underline underline-offset-2"
                          >
                            Regenerate this question
                          </Link>
                        )}
                      </th>
                      <td className="px-4 py-4 align-top tabular-nums">
                        {row.stats.answered}
                      </td>
                      <td className="px-4 py-4 align-top tabular-nums">
                        {percentage(row.stats.accuracy)}
                      </td>
                      <td className="px-4 py-4 align-top">
                        {renderDistribution(row)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </section>
    </PageContainer>
  );
}
