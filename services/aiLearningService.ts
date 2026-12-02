import api from "@/lib/axiosConfig";
import type { ApiSuccess } from "@/types/lesson";
import type {
  PerformanceAnalysisResponse,
  PracticeQuiz,
} from "@/types/aiLearning";

export const aiLearningService = {
  getPerformanceAnalysis: async (): Promise<PerformanceAnalysisResponse> => {
    const response = await api.get<ApiSuccess<PerformanceAnalysisResponse>>(
      "/ai/performance-analysis",
    );
    return response.data.data;
  },

  generatePracticeQuiz: async (
    topic: string,
    numberOfQuestions: number,
  ): Promise<PracticeQuiz> => {
    const response = await api.post<ApiSuccess<PracticeQuiz>>(
      "/ai/practice-quiz",
      { topic, numberOfQuestions },
    );
    return response.data.data;
  },
};
