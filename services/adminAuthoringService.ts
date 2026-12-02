import api from "@/lib/axiosConfig";
import type {
  AdminAuthoringQuestion,
  GenerateLessonQuestionsInput,
  GenerateLessonQuestionsResponse,
  RegenerateQuestionResponse,
  RegenerationReason,
  SaveReviewedQuestionsInput,
  SaveReviewedQuestionsResponse,
} from "@/types/adminAuthoring";
import type { ApiSuccess } from "@/types/lesson";

export const adminAuthoringService = {
  generateLessonQuestions: async (
    lessonId: number,
    input: GenerateLessonQuestionsInput,
  ): Promise<GenerateLessonQuestionsResponse> => {
    const response = await api.post<ApiSuccess<GenerateLessonQuestionsResponse>>(
      `/admin/lessons/${lessonId}/ai/generate-questions`,
      input,
    );
    return response.data.data;
  },

  saveReviewedQuestions: async (
    lessonId: number,
    input: SaveReviewedQuestionsInput,
  ): Promise<SaveReviewedQuestionsResponse> => {
    const response = await api.post<ApiSuccess<SaveReviewedQuestionsResponse>>(
      `/admin/lessons/${lessonId}/questions/bulk`,
      input,
    );
    return response.data.data;
  },

  regenerateQuestion: async (
    questionId: number,
    reason: RegenerationReason,
    feedback?: string,
  ): Promise<RegenerateQuestionResponse> => {
    const response = await api.post<ApiSuccess<RegenerateQuestionResponse>>(
      `/admin/questions/${questionId}/ai/regenerate`,
      { reason, ...(feedback ? { feedback } : {}) },
    );
    return response.data.data;
  },
};

export type { AdminAuthoringQuestion };
