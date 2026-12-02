import api from "@/lib/axiosConfig";
import type { AdminLessonAnalytics } from "@/types/adminAnalytics";
import type {
  AdminLesson,
  AdminLessonSummary,
  AdminLessonWriteInput,
  AdminLessonQuestion,
  AdminQuestionUpdateInput,
  AdminQuestionWriteInput,
  ApiSuccess,
  LessonSummary,
  StudentAttemptStart,
  StudentLessonDetail,
} from "@/types/lesson";

export const lessonService = {
  listPublished: async (): Promise<LessonSummary[]> => {
    const response = await api.get<ApiSuccess<{ lessons: LessonSummary[] }>>(
      "/lessons",
    );
    return response.data.data.lessons;
  },

  getPublishedById: async (lessonId: number): Promise<StudentLessonDetail> => {
    const response = await api.get<ApiSuccess<StudentLessonDetail>>(
      `/lessons/${lessonId}`,
    );
    return response.data.data;
  },

  startOrResumeAttempt: async (
    lessonId: number,
  ): Promise<StudentAttemptStart> => {
    const response = await api.post<ApiSuccess<StudentAttemptStart>>(
      `/lessons/${lessonId}/attempts`,
    );
    return response.data.data;
  },

  listAdmin: async (): Promise<AdminLessonSummary[]> => {
    const response = await api.get<{
      success: true;
      lessons: AdminLessonSummary[];
    }>("/admin/lessons");
    return response.data.lessons;
  },

  getAdminById: async (lessonId: number): Promise<AdminLesson> => {
    const response = await api.get<{ success: true; lesson: AdminLesson }>(
      `/admin/lessons/${lessonId}`,
    );
    return response.data.lesson;
  },

  publishAdminLesson: async (lessonId: number): Promise<AdminLesson> => {
    const response = await api.post<{
      success: true;
      lesson: AdminLesson;
    }>(`/admin/lessons/${lessonId}/publish`);
    return response.data.lesson;
  },

  unpublishAdminLesson: async (lessonId: number): Promise<AdminLesson> => {
    const response = await api.post<{
      success: true;
      lesson: AdminLesson;
    }>(`/admin/lessons/${lessonId}/unpublish`);
    return response.data.lesson;
  },

  getAdminLessonAnalytics: async (
    lessonId: number,
  ): Promise<AdminLessonAnalytics> => {
    const response = await api.get<ApiSuccess<AdminLessonAnalytics>>(
      `/admin/lessons/${lessonId}/analytics`,
    );
    return response.data.data;
  },

  create: async (lesson: AdminLessonWriteInput): Promise<AdminLesson> => {
    const response = await api.post<{ success: true; lesson: AdminLesson }>(
      "/admin/lessons",
      { ...lesson, status: "draft" },
    );
    return response.data.lesson;
  },

  update: async (
    lessonId: number,
    lesson: AdminLessonWriteInput,
  ): Promise<AdminLesson> => {
    const response = await api.put<{ success: true; lesson: AdminLesson }>(
      `/admin/lessons/${lessonId}`,
      lesson,
    );
    return response.data.lesson;
  },

  delete: async (lessonId: number): Promise<void> => {
    await api.delete<{ success: true; message: string }>(
      `/admin/lessons/${lessonId}`,
    );
  },

  listAdminQuestions: async (
    lessonId: number,
  ): Promise<AdminLessonQuestion[]> => {
    const response = await api.get<{
      success: true;
      questions: AdminLessonQuestion[];
    }>(`/admin/lessons/${lessonId}/questions`);
    return response.data.questions;
  },

  createAdminQuestion: async (
    lessonId: number,
    question: AdminQuestionWriteInput,
  ): Promise<AdminLessonQuestion> => {
    const response = await api.post<{
      success: true;
      question: AdminLessonQuestion;
    }>(`/admin/lessons/${lessonId}/questions`, question);
    return response.data.question;
  },

  updateAdminQuestion: async (
    lessonId: number,
    questionId: number,
    question: AdminQuestionUpdateInput,
  ): Promise<AdminLessonQuestion> => {
    const response = await api.put<{
      success: true;
      question: AdminLessonQuestion;
    }>(
      `/admin/lessons/${lessonId}/questions/${questionId}`,
      question,
    );
    return response.data.question;
  },

  deleteAdminQuestion: async (
    lessonId: number,
    questionId: number,
  ): Promise<void> => {
    await api.delete<{ success: true; message: string }>(
      `/admin/lessons/${lessonId}/questions/${questionId}`,
    );
  },
};
