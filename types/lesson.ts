export type LessonDifficulty = "beginner" | "intermediate" | "advanced";
export type LessonStatus = "draft" | "published";
export type LessonQuestionType = "multiple_choice" | "free_text";

export interface LessonSummary {
  id: number;
  title: string;
  description: string | null;
  videoUrl: string | null;
  topic: string | null;
  defaultDifficulty: LessonDifficulty | null;
  publishedAt: string | null;
}

export interface AdminLesson {
  id: number;
  title: string;
  description: string | null;
  videoUrl: string | null;
  topic: string | null;
  defaultDifficulty: LessonDifficulty | null;
  status: LessonStatus;
  publishedAt: string | null;
  createdAt?: string;
  questionCount?: number;
  questions?: unknown[];
}

export interface AdminLessonWriteInput {
  title: string;
  description: string;
  videoUrl: string | null;
  topic: string | null;
  defaultDifficulty: LessonDifficulty | null;
}

export interface AdminQuestionOption {
  id: number;
  questionId: number;
  optionText: string;
  isCorrect: boolean;
  position: number;
}

export interface AdminLessonQuestion {
  id: number;
  lessonId: number;
  questionText: string;
  questionType: LessonQuestionType;
  explanation: string | null;
  referenceAnswer: string | null;
  source: "manual" | "ai";
  difficulty: LessonDifficulty | null;
  position: number;
  options: AdminQuestionOption[];
}

export interface AdminQuestionOptionInput {
  optionText: string;
  isCorrect: boolean;
}

export interface AdminQuestionWriteInput {
  questionText: string;
  questionType: LessonQuestionType;
  explanation: string | null;
  referenceAnswer: string | null;
  difficulty: LessonDifficulty | null;
  options: AdminQuestionOptionInput[];
}

export type AdminQuestionUpdateInput = Omit<
  AdminQuestionWriteInput,
  "options"
> & {
  options?: AdminQuestionOptionInput[];
};

export interface AdminLessonSummary extends AdminLesson {
  createdAt: string;
  questionCount: number;
}

export interface LessonQuestionOption {
  id: number;
  optionText: string;
}

export interface StudentLessonQuestion {
  id: number;
  questionText: string;
  questionType: LessonQuestionType;
  options: LessonQuestionOption[];
}

export interface StudentLessonDetail {
  id: number;
  title: string;
  description: string | null;
  videoUrl: string | null;
  questions: StudentLessonQuestion[];
}

export interface AttemptSummary {
  id: number;
  lessonId: number;
  status: "in_progress" | "completed";
  score: number;
  totalQuestions: number;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
}

export interface StudentAttemptStart {
  attempt: AttemptSummary;
  lesson: { id: number; title: string };
  questions: StudentLessonQuestion[];
  existingAnswers: Record<number, number | null>;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}
