"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { AdminLessonSummary, LessonStatus } from "@/types/lesson";

type StatusFilter = "all" | LessonStatus;

const statusClass: Record<LessonStatus, string> = {
  draft: "bg-amber-100 text-amber-900",
  published: "bg-green-100 text-green-900",
};

export default function AdminLessonsPage() {
  const [lessons, setLessons] = useState<AdminLessonSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadLessons = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const result = await lessonService.listAdmin();
        if (active) setLessons(result);
      } catch (error) {
        if (active) setLoadError(messageForApiError(error));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLessons();
    return () => {
      active = false;
    };
  }, [reloadCount]);

  const filteredLessons =
    statusFilter === "all"
      ? lessons
      : lessons.filter((lesson) => lesson.status === statusFilter);

  const deleteLesson = async (lesson: AdminLessonSummary) => {
    const confirmation = await Swal.fire({
      title: "Delete this lesson?",
      text: `"${lesson.title}" will be permanently deleted.`,
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Delete lesson",
    });
    if (!confirmation.isConfirmed) return;

    setDeletingId(lesson.id);
    setActionError(null);
    setSuccessMessage(null);
    try {
      await lessonService.delete(lesson.id);
      setLessons((current) => current.filter((item) => item.id !== lesson.id));
      setSuccessMessage("Lesson deleted.");
    } catch (error) {
      setActionError(messageForApiError(error));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <PageContainer>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
            Admin workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
            Lessons
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            Create and manage lessons for students.
          </p>
        </div>
        <Button as="link" href="/admin/lessons/create">
          Create lesson
        </Button>
      </header>

      {actionError && <Alert>{actionError}</Alert>}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}

      <div className="my-5 max-w-xs space-y-1.5">
        <label
          htmlFor="lesson-status-filter"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Filter by status
        </label>
        <select
          id="lesson-status-filter"
          value={statusFilter}
          onChange={(event) => {
            const value = event.target.value;
            setStatusFilter(
              value === "draft" || value === "published" ? value : "all",
            );
          }}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
        >
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </div>

      {loading && <LoadingSpinner title="Loading lessons..." />}

      {!loading && loadError && (
        <div className="space-y-4">
          <Alert>{loadError}</Alert>
          <Button
            variant="outline"
            onClick={() => setReloadCount((count) => count + 1)}
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && !loadError && filteredLessons.length === 0 && (
        <EmptyState
          title={lessons.length === 0 ? "No lessons yet" : "No matching lessons"}
          description={
            lessons.length === 0
              ? "Create a lesson to begin building your learning content."
              : "Choose another status filter to see more lessons."
          }
          action={
            lessons.length === 0 ? (
              <Button as="link" href="/admin/lessons/create">
                Create lesson
              </Button>
            ) : undefined
          }
        />
      )}

      {!loading && !loadError && filteredLessons.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead className="border-b border-[var(--border)] bg-slate-50 text-sm text-[var(--text-secondary)]">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Lesson
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Topic
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Questions
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredLessons.map((lesson) => (
                <tr key={lesson.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium text-[var(--text-primary)]">
                      {lesson.title}
                    </p>
                    <p className="mt-1 max-w-md truncate text-sm text-[var(--text-secondary)]">
                      {lesson.description || "No description"}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-sm text-[var(--text-secondary)]">
                    {lesson.topic || "—"}
                  </td>
                  <td className="px-5 py-4 text-sm text-[var(--text-secondary)]">
                    {lesson.questionCount}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass[lesson.status]}`}
                    >
                      {lesson.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/lessons/${lesson.id}/questions`}
                        className="text-sm font-medium text-[var(--brand)] hover:underline"
                      >
                        Questions
                      </Link>
                      <Link
                        href={`/admin/lessons/${lesson.id}/analytics`}
                        className="text-sm font-medium text-[var(--brand)] hover:underline"
                      >
                        Analytics
                      </Link>
                      <Link
                        href={`/admin/lessons/${lesson.id}/edit`}
                        className="text-sm font-medium text-[var(--brand)] hover:underline"
                      >
                        Edit
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void deleteLesson(lesson)}
                        disabled={deletingId === lesson.id}
                      >
                        {deletingId === lesson.id ? "Deleting..." : "Delete"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </PageContainer>
  );
}
