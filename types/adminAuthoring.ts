import type { LessonDifficulty, LessonQuestionType } from "./lesson";

export interface AdminAuthoringQuestion {
  questionType: LessonQuestionType;
  question: string;
  options?: string[];
  correctAnswer?: string;
  referenceAnswer?: string;
  explanation: string;
}

export interface GenerateLessonQuestionsInput {
  numberOfQuestions: number;
  difficulty: LessonDifficulty;
  questionType: LessonQuestionType;
}

export interface GenerateLessonQuestionsResponse {
  lessonId: number;
  topic: string;
  difficulty: LessonDifficulty;
  questions: AdminAuthoringQuestion[];
}

export interface SaveReviewedQuestionsInput {
  source: "ai" | "manual";
  difficulty?: LessonDifficulty;
  questions: AdminAuthoringQuestion[];
}

export interface SaveReviewedQuestionsResponse {
  lessonId: number;
  created: number;
  questionIds: number[];
}

export type RegenerationReason =
  | "unclear"
  | "too_easy"
  | "too_hard"
  | "incorrect"
  | "other";

export interface RegenerateQuestionResponse {
  questionId: number;
  topic: string;
  difficulty: LessonDifficulty;
  question: AdminAuthoringQuestion;
}
