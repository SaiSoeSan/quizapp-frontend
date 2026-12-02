"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { messageForApiError, toApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { StudentLessonDetail } from "@/types/lesson";
import YouTubeEmbed from "@/components/lesson/YouTubeEmbed";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";

function LessonDetail({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const id = Number(lessonId);
  const validId = Number.isSafeInteger(id) && id > 0;
  const [lesson, setLesson] = useState<StudentLessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!validId) return;
    let active = true;

    const loadLesson = async () => {
      try {
        const result = await lessonService.getPublishedById(id);
        if (active) setLesson(result);
      } catch (requestError) {
        if (!active) return;
        if (toApiError(requestError).status === 404) {
          setNotFound(true);
        } else {
          setError(messageForApiError(requestError));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLesson();
    return () => {
      active = false;
    };
  }, [id, reloadCount, validId]);

  const retry = () => {
    setError(null);
    setNotFound(false);
    setLoading(true);
    setReloadCount((count) => count + 1);
  };

  const startPractice = async () => {
    if (!lesson) return;
    setError(null);
    setStarting(true);
    try {
      const result = await lessonService.startOrResumeAttempt(lesson.id);
      if (!Number.isSafeInteger(result.attempt?.id)) {
        setError("The server returned an invalid response. Please try again.");
        return;
      }
      router.push(`/student/attempts/${result.attempt.id}`);
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setStarting(false);
    }
  };

  if (!validId || notFound) {
    return (
      <PageContainer>
        <EmptyState
          title="Lesson not found"
          description="This lesson may be unpublished or no longer available."
          action={
            <Link
              href="/student/lessons"
              className="font-medium text-[var(--brand)] underline underline-offset-4"
            >
              Back to lessons
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Link
        href="/student/lessons"
        className="text-sm font-medium text-[var(--brand)] underline underline-offset-4"
      >
        Back to lessons
      </Link>

      {loading && (
        <div className="mt-6">
          <LoadingSpinner title="Loading lesson..." />
        </div>
      )}

      {!loading && error && (
        <div className="mt-6 space-y-4">
          <Alert>{error}</Alert>
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!loading && lesson && (
        <article className="mt-6">
          <header className="mb-6">
            <h1 className="text-3xl font-bold text-[var(--text-primary)]">
              {lesson.title}
            </h1>
            <p className="mt-3 max-w-3xl text-[var(--text-secondary)]">
              {lesson.description || "No description has been added for this lesson."}
            </p>
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              {lesson.questions.length} practice{" "}
              {lesson.questions.length === 1 ? "question" : "questions"}
            </p>
          </header>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
            <YouTubeEmbed url={lesson.videoUrl} />

            <aside className="h-fit rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Ready to practice?
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Your attempt will be saved as you answer. Starting again resumes
                any unfinished attempt for this lesson.
              </p>
              {error && (
                <div className="mt-4">
                  <Alert>{error}</Alert>
                </div>
              )}
              <Button
                variant="danger"
                className="mt-5 w-full"
                onClick={startPractice}
                loading={starting}
              >
                Start or continue practice
              </Button>
            </aside>
          </div>
        </article>
      )}
    </PageContainer>
  );
}

export default function StudentLessonDetailPage() {
  const params = useParams<{ lessonId: string }>();
  const lessonId = params.lessonId;
  return <LessonDetail key={lessonId} lessonId={lessonId} />;
}
