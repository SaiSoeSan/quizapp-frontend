export type AiChatRole = "user" | "assistant";

export interface AiChatEntry {
  id: number;
  role: AiChatRole;
  message: string;
}

export interface AiChatResponse {
  message: string;
}
