export interface AttemptUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface AttemptLesson {
  id: number;
  title: string;
}

export interface Attempt {
  id: number;
  userId: number;
  lessonId: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  isSubmitted: boolean;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: AttemptUser | null;
  lesson: AttemptLesson | null;
}

export interface LessonAttemptStats {
  lessonId: number;
  totalAttempts: number;
  totalQuestions: number;
  averageScore: number;
  lesson: AttemptLesson | null;
}

export interface AttemptStatsResponse {
  success: boolean;
  totalAttempts: number;
  recentAttempts: Attempt[];
}

export interface AllAttemptsResponse {
  success: boolean;
  attempts: Attempt[];
  lessonStats: LessonAttemptStats[];
  total: number;
}
