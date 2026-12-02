import type { AttemptSummary } from "./lesson";

export interface StudentAttemptAnswer {
  id: number;
  questionId: number;
  question: { id: number; text: string } | null;
  selectedOption: { id: number; text: string } | null;
  freeTextAnswer: string | null;
  isCorrect: boolean | null;
  score: number | null;
  feedback: string | null;
  hintsUsed: number;
  explanation: string | null;
  answeredAt: string | null;
}

export interface StudentAttemptDetail {
  attempt: AttemptSummary;
  answers: StudentAttemptAnswer[];
}

export interface AttemptListData {
  attempts: AttemptSummary[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AttemptCompletionResult {
  attemptId: number;
  status: "completed";
  score: number;
  totalQuestions: number;
  completedAt: string;
}

export interface AttemptProgress {
  answered: number;
  total: number;
}

export interface MultipleChoiceAnswerResult {
  questionId: number;
  isCorrect: boolean;
  correctOptionId: number | null;
  explanation: string | null;
  explanationStatus: "stored" | "ok" | "unavailable";
  progress: AttemptProgress;
}

export interface FreeTextAnswerResult {
  questionId: number;
  isCorrect: boolean | null;
  score: number | null;
  feedback: string | null;
  evaluationStatus: "ai" | "unavailable";
  explanation: string | null;
  explanationStatus: "ok" | "unavailable";
  progress: AttemptProgress;
}

export type AttemptAnswerResult =
  | MultipleChoiceAnswerResult
  | FreeTextAnswerResult;

export interface AnswerEvaluationResult {
  questionId: number;
  score: number;
  verdict: string;
  feedback: string;
  missingPoints: string[];
  isCorrect: boolean;
}

export interface AttemptHintResult {
  questionId: number;
  hintLevel: number;
  hint: string;
}

export interface AttemptExplanationResult {
  questionId: number;
  selectedOptionId: number | null;
  isCorrect: boolean;
  correctOptionId: number | null;
  explanation: string;
  explanationStatus: "stored" | "ai";
}
