import type { LessonDifficulty, LessonQuestionType } from "./lesson";

export interface LessonQuestionOptionAnalytics {
  optionId: number;
  count: number;
}

export interface LessonQuestionAnalytics {
  questionId: number;
  accuracy: number;
  answered: number;
  optionDistribution: LessonQuestionOptionAnalytics[];
}

export interface AdminLessonAnalytics {
  lessonId: number;
  attempts: {
    started: number;
    completed: number;
  };
  averageScore: number;
  questions: LessonQuestionAnalytics[];
  mostMissed: number[];
}

export interface AnalyticsQuestionRow {
  id: number;
  position: number;
  questionText: string;
  questionType: LessonQuestionType;
  difficulty: LessonDifficulty | null;
  options: Array<{
    id: number;
    optionText: string;
    isCorrect: boolean;
    position: number;
  }>;
}
