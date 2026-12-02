"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AdminLessonForm from "@/components/lesson/AdminLessonForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { AdminLesson, AdminLessonWriteInput } from "@/types/lesson";

export default function EditAdminLessonPage() {
  const { lessonId: rawLessonId } = useParams<{ lessonId: string }>();
  const lessonId = Number(rawLessonId);
  const router = useRouter();
  const [lesson, setLesson] = useState<AdminLesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadLesson = async () => {
      if (!Number.isInteger(lessonId) || lessonId < 1) {
        setError("This lesson could not be found.");
        setLoading(false);
        return;
      }

      try {
        const result = await lessonService.getAdminById(lessonId);
        if (active) setLesson(result);
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLesson();
    return () => {
      active = false;
    };
  }, [lessonId]);

  const updateLesson = async (data: AdminLessonWriteInput) => {
    await lessonService.update(lessonId, data);
    router.push("/admin/lessons");
  };

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading lesson..." />
      </PageContainer>
    );
  }

  if (error || !lesson) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{error || "This lesson could not be found."}</Alert>
          <Button as="link" href="/admin/lessons" variant="outline">
            Back to lessons
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Admin workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
          Edit lesson
        </h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Update the lesson details for “{lesson.title}”.
        </p>
      </header>
      <AdminLessonForm
        initialData={lesson}
        submitLabel="Save changes"
        onSubmit={updateLesson}
      />
    </PageContainer>
  );
}
