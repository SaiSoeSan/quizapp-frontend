"use client";

import Link from "next/link";
import { useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { messageForApiError, toApiError } from "@/lib/api";
import { getPublishReadinessProblems } from "@/lib/lessonReadiness";
import { lessonService } from "@/services/lessonService";
import type { PublishReadinessProblem } from "@/lib/lessonReadiness";
import type { AdminLesson, AdminLessonQuestion } from "@/types/lesson";

interface LessonPublishPanelProps {
  lesson: AdminLesson;
  questions: AdminLessonQuestion[];
  onLessonChanged: (lesson: AdminLesson) => void;
}

const ProblemList = ({
  lessonId,
  problems,
}: {
  lessonId: number;
  problems: PublishReadinessProblem[];
}) => (
  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
    {problems.map((item, index) => {
      const questionLink = item.questionId
        ? `/admin/lessons/${lessonId}/questions#question-${item.questionId}`
        : item.problem.toLowerCase().includes("question")
          ? `/admin/lessons/${lessonId}/questions`
          : `/admin/lessons/${lessonId}/edit`;

      return (
        <li key={`${item.questionId ?? "lesson"}-${item.problem}-${index}`}>
          <span>{item.problem}</span>{" "}
          <Link
            href={questionLink}
            className="font-medium underline underline-offset-2"
          >
            {item.questionId
              ? `Open question ${item.questionId}`
              : item.problem.toLowerCase().includes("question")
                ? "Manage questions"
                : "Edit lesson details"}
          </Link>
        </li>
      );
    })}
  </ul>
);

export default function LessonPublishPanel({
  lesson,
  questions,
  onLessonChanged,
}: LessonPublishPanelProps) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverProblems, setServerProblems] = useState<
    PublishReadinessProblem[]
  >([]);
  const [success, setSuccess] = useState<string | null>(null);
  const readinessProblems = getPublishReadinessProblems(lesson, questions);
  const isPublished = lesson.status === "published";

  const updateStatus = async () => {
    setWorking(true);
    setError(null);
    setServerProblems([]);
    setSuccess(null);
    try {
      const updatedLesson = isPublished
        ? await lessonService.unpublishAdminLesson(lesson.id)
        : await lessonService.publishAdminLesson(lesson.id);
      onLessonChanged(updatedLesson);
      setSuccess(
        isPublished
          ? "Lesson unpublished. You can now edit its content."
          : "Lesson published and available to students.",
      );
    } catch (requestError) {
      const apiError = toApiError(requestError);
      setError(messageForApiError(apiError));
      if (apiError.status === 409) {
        setServerProblems(
          apiError.errors.map((item) => ({
            questionId: item.questionId ?? null,
            problem: item.message,
          })),
        );
      }
    } finally {
      setWorking(false);
    }
  };

  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Publish workflow
            </h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                isPublished
                  ? "bg-green-100 text-green-900"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {lesson.status}
            </span>
          </div>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            The backend rechecks readiness when you publish.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => void updateStatus()}
            loading={working}
            variant={isPublished ? "outline" : "success"}
          >
            {working
              ? isPublished
                ? "Unpublishing..."
                : "Publishing..."
              : isPublished
                ? "Unpublish"
                : "Publish"}
          </Button>
          <Button
            as="link"
            href={`/admin/lessons/${lesson.id}/analytics`}
            variant="outline"
          >
            View analytics
          </Button>
        </div>
      </div>

      <div className="mt-4">
        {readinessProblems.length === 0 ? (
          <Alert variant="success">
            This lesson is ready to publish: it has a title, description, and
            valid questions.
          </Alert>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
            <p className="text-sm font-semibold">
              Fix these readiness items before publishing:
            </p>
            <ProblemList
              lessonId={lesson.id}
              problems={readinessProblems}
            />
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 space-y-2">
          <Alert>{error}</Alert>
          {serverProblems.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-900">
              <p className="text-sm font-semibold">
                The server reported these readiness problems:
              </p>
              <ProblemList lessonId={lesson.id} problems={serverProblems} />
            </div>
          )}
        </div>
      )}
      {success && (
        <div className="mt-4">
          <Alert variant="success">{success}</Alert>
        </div>
      )}
    </Card>
  );
}
