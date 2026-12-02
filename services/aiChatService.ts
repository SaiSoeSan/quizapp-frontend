import api from "@/lib/axiosConfig";
import type { ApiSuccess } from "@/types/lesson";
import type { AiChatResponse } from "@/types/aiChat";

export const aiChatService = {
  sendMessage: async (message: string): Promise<AiChatResponse> => {
    const response = await api.post<ApiSuccess<AiChatResponse>>("/ai/chat", {
      message,
    });
    return response.data.data;
  },
};
