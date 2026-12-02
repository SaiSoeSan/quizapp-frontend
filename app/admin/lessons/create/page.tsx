"use client";

import { useRouter } from "next/navigation";
import AdminLessonForm from "@/components/lesson/AdminLessonForm";
import PageContainer from "@/components/ui/PageContainer";
import { lessonService } from "@/services/lessonService";
import type { AdminLessonWriteInput } from "@/types/lesson";

export default function CreateAdminLessonPage() {
  const router = useRouter();

  const createLesson = async (data: AdminLessonWriteInput) => {
    await lessonService.create(data);
    router.push("/admin/lessons");
  };

  return (
    <PageContainer>
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Admin workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
          Create lesson
        </h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Add the lesson details. You can add questions after it is created.
        </p>
      </header>
      <AdminLessonForm submitLabel="Create lesson" onSubmit={createLesson} />
    </PageContainer>
  );
}
