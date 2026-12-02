import api from "@/lib/axiosConfig";
import type { AttemptStatsResponse, AllAttemptsResponse } from "@/types/attempt";
import type { ApiSuccess } from "@/types/lesson";
import type {
  AnswerEvaluationResult,
  AttemptAnswerResult,
  AttemptCompletionResult,
  AttemptExplanationResult,
  AttemptHintResult,
  AttemptListData,
  StudentAttemptDetail,
} from "@/types/lessonAttempt";

export type AttemptAnswerSubmission =
  | { questionId: number; selectedOptionId: number }
  | { questionId: number; freeTextAnswer: string };

export const attemptService = {
  getById: async (attemptId: number): Promise<StudentAttemptDetail> => {
    const response = await api.get<ApiSuccess<StudentAttemptDetail>>(
      `/attempts/${attemptId}`,
    );
    return response.data.data;
  },

  submitAnswer: async (
    attemptId: number,
    answer: AttemptAnswerSubmission,
  ): Promise<AttemptAnswerResult> => {
    const response = await api.post<ApiSuccess<AttemptAnswerResult>>(
      `/attempts/${attemptId}/answers`,
      answer,
    );
    return response.data.data;
  },

  complete: async (attemptId: number): Promise<AttemptCompletionResult> => {
    const response = await api.post<ApiSuccess<AttemptCompletionResult>>(
      `/attempts/${attemptId}/complete`,
    );
    return response.data.data;
  },

  list: async (page = 1, pageSize = 20): Promise<AttemptListData> => {
    const response = await api.get<ApiSuccess<AttemptListData>>("/attempts", {
      params: { page, pageSize },
    });
    return response.data.data;
  },

  requestHint: async (
    attemptId: number,
    questionId: number,
    hintLevel: number,
  ): Promise<AttemptHintResult> => {
    const response = await api.post<ApiSuccess<AttemptHintResult>>(
      "/ai/hint",
      { attemptId, questionId, hintLevel },
    );
    return response.data.data;
  },

  retryEvaluation: async (
    attemptId: number,
    questionId: number,
    studentAnswer: string,
  ): Promise<AnswerEvaluationResult> => {
    const response = await api.post<ApiSuccess<AnswerEvaluationResult>>(
      "/ai/evaluate-answer",
      { attemptId, questionId, studentAnswer },
    );
    return response.data.data;
  },

  explainAnswer: async (
    attemptId: number,
    questionId: number,
  ): Promise<AttemptExplanationResult> => {
    const response = await api.post<ApiSuccess<AttemptExplanationResult>>(
      "/ai/explain",
      { attemptId, questionId },
    );
    return response.data.data;
  },

  getStats: async (): Promise<AttemptStatsResponse> => {
    const response = await api.get<AttemptStatsResponse>(
      "/admin/attempts/stats",
    );
    return response.data;
  },

  getAll: async (): Promise<AllAttemptsResponse> => {
    const response = await api.get<AllAttemptsResponse>("/admin/attempts");
    return response.data;
  },
};
