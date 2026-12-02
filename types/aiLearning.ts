export interface TopicPerformance {
  topic: string;
  accuracy: number;
  questionsAnswered: number;
}

export interface InsufficientPerformanceAnalysis {
  status: "insufficient_data";
  minimumAnswers: number;
  answered: number;
}

export interface PerformanceAnalysis {
  summary: string;
  weakTopics: TopicPerformance[];
  strongTopics: TopicPerformance[];
  recommendations: string[];
}

export type PerformanceAnalysisResponse =
  | InsufficientPerformanceAnalysis
  | PerformanceAnalysis;

export interface PracticeQuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface PracticeQuiz {
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  questions: PracticeQuizQuestion[];
}
