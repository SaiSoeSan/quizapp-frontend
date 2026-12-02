import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attemptService } from "@/services/attemptService";
import { lessonService } from "@/services/lessonService";
import type {
  AttemptSummary,
  StudentLessonDetail,
} from "@/types/lesson";
import type {
  AttemptListData,
  StudentAttemptDetail,
} from "@/types/lessonAttempt";
import AttemptHistoryPage from "./page";
import AttemptResultPage from "./[attemptId]/result/page";
import AttemptReviewPage from "./[attemptId]/review/page";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "41" }),
  useRouter: () => navigation,
}));

vi.mock("@/services/attemptService", () => ({
  attemptService: {
    getById: vi.fn(),
    list: vi.fn(),
    submitAnswer: vi.fn(),
    complete: vi.fn(),
    requestHint: vi.fn(),
    retryEvaluation: vi.fn(),
    explainAnswer: vi.fn(),
    getStats: vi.fn(),
    getAll: vi.fn(),
  },
}));

vi.mock("@/services/lessonService", () => ({
  lessonService: {
    listPublished: vi.fn(),
    getPublishedById: vi.fn(),
    startOrResumeAttempt: vi.fn(),
  },
}));

const completedAttempt: AttemptSummary = {
  id: 41,
  lessonId: 12,
  status: "completed",
  score: 1.5,
  totalQuestions: 2,
  startedAt: "2026-03-01T10:00:00.000Z",
  completedAt: "2026-03-01T10:05:00.000Z",
  createdAt: "2026-03-01T10:00:00.000Z",
};

const answerDetail: StudentAttemptDetail = {
  attempt: completedAttempt,
  answers: [
    {
      id: 1,
      questionId: 83,
      question: { id: 83, text: "Which keyword declares a reassignable variable?" },
      selectedOption: { id: 1, text: "const" },
      freeTextAnswer: null,
      isCorrect: false,
      score: 0,
      feedback: null,
      hintsUsed: 0,
      explanation: "let can be reassigned.",
      answeredAt: "2026-03-01T10:01:00.000Z",
    },
    {
      id: 2,
      questionId: 84,
      question: { id: 84, text: "What is a function?" },
      selectedOption: null,
      freeTextAnswer: "A reusable block of code.",
      isCorrect: true,
      score: 100,
      feedback: "Your definition is clear.",
      hintsUsed: 0,
      explanation: "Your definition is clear.",
      answeredAt: "2026-03-01T10:02:00.000Z",
    },
  ],
};

const lesson: StudentLessonDetail = {
  id: 12,
  title: "JavaScript Fundamentals",
  description: "Core JavaScript concepts.",
  videoUrl: null,
  questions: [
    {
      id: 83,
      questionText: "Which keyword declares a reassignable variable?",
      questionType: "multiple_choice",
      options: [
        { id: 1, optionText: "const" },
        { id: 2, optionText: "let" },
      ],
    },
    {
      id: 84,
      questionText: "What is a function?",
      questionType: "free_text",
      options: [],
    },
  ],
};

describe("attempt result, history, and review screens", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(attemptService.getById).mockResolvedValue(answerDetail);
    vi.mocked(attemptService.list).mockResolvedValue({
      attempts: [completedAttempt],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    } satisfies AttemptListData);
    vi.mocked(lessonService.getPublishedById).mockResolvedValue(lesson);
    vi.mocked(lessonService.listPublished).mockResolvedValue([
      {
        id: 12,
        title: "JavaScript Fundamentals",
        description: "Core JavaScript concepts.",
        videoUrl: null,
        topic: "JavaScript",
        defaultDifficulty: "beginner",
        publishedAt: "2026-03-01T10:00:00.000Z",
      },
    ]);
  });

  it("shows a score summary and per-question results", async () => {
    render(<AttemptResultPage />);

    expect(await screen.findByRole("img", { name: "75% score" })).toBeInTheDocument();
    expect(screen.getByText("Got it")).toBeInTheDocument();
    expect(screen.getByText("Still learning")).toBeInTheDocument();
    expect(screen.getByText("1. Which keyword declares a reassignable variable?")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Review mistakes" }),
    ).toHaveAttribute("href", "/student/attempts/41/review");
  });

  it("loads the correct option only after the backend explanation request", async () => {
    vi.mocked(attemptService.explainAnswer).mockResolvedValue({
      questionId: 83,
      selectedOptionId: 1,
      isCorrect: false,
      correctOptionId: 2,
      explanation: "let is reassignable; const is not.",
      explanationStatus: "ai",
    });

    render(<AttemptReviewPage />);
    expect(
      await screen.findByText(/Which keyword declares a reassignable variable\?/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Correct answer: let")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Show correct answer and explanation",
      }),
    );

    expect(await screen.findByText("Correct answer: let")).toBeInTheDocument();
    expect(
      screen.getByText("let is reassignable; const is not."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Show correct answer and explanation",
      }),
    ).not.toBeInTheDocument();
    expect(attemptService.explainAnswer).toHaveBeenCalledWith(41, 83);
  });

  it("shows paginated attempt history with lesson names and status", async () => {
    const inProgressAttempt = {
      ...completedAttempt,
      id: 42,
      status: "in_progress" as const,
      score: 0,
      completedAt: null,
    };
    vi.mocked(attemptService.list).mockResolvedValue({
      attempts: [completedAttempt, inProgressAttempt],
      pagination: { page: 1, pageSize: 20, total: 2, totalPages: 1 },
    });

    render(<AttemptHistoryPage />);

    expect(
      await screen.findAllByText("JavaScript Fundamentals"),
    ).toHaveLength(2);
    expect(screen.getByText("75% score")).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    expect(attemptService.list).toHaveBeenCalledWith(1, 20);
  });
});
