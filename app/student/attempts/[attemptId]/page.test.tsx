import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attemptService } from "@/services/attemptService";
import { lessonService } from "@/services/lessonService";
import type { AttemptSummary, StudentLessonQuestion } from "@/types/lesson";
import type { StudentAttemptDetail } from "@/types/lessonAttempt";
import AttemptRunnerPage from "./page";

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
    submitAnswer: vi.fn(),
    complete: vi.fn(),
    requestHint: vi.fn(),
    retryEvaluation: vi.fn(),
  },
}));

vi.mock("@/services/lessonService", () => ({
  lessonService: {
    startOrResumeAttempt: vi.fn(),
  },
}));

const attempt: AttemptSummary = {
  id: 41,
  lessonId: 12,
  status: "in_progress",
  score: 0,
  totalQuestions: 2,
  startedAt: "2026-03-01T10:00:00.000Z",
  completedAt: null,
  createdAt: "2026-03-01T10:00:00.000Z",
};

const questions: StudentLessonQuestion[] = [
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
];

const detail: StudentAttemptDetail = { attempt, answers: [] };

const startResponse = {
  attempt,
  lesson: { id: 12, title: "JavaScript Fundamentals" },
  questions,
  existingAnswers: {},
};

describe("student attempt runner", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(attemptService.getById).mockResolvedValue(detail);
    vi.mocked(lessonService.startOrResumeAttempt).mockResolvedValue(startResponse);
  });

  it("submits answers, retries unavailable free-text feedback, and completes", async () => {
    vi.mocked(attemptService.submitAnswer)
      .mockResolvedValueOnce({
        questionId: 83,
        isCorrect: true,
        correctOptionId: 2,
        explanation: "let can be reassigned.",
        explanationStatus: "stored",
        progress: { answered: 1, total: 2 },
      })
      .mockResolvedValueOnce({
        questionId: 84,
        isCorrect: null,
        score: null,
        feedback: null,
        evaluationStatus: "unavailable",
        explanation: null,
        explanationStatus: "unavailable",
        progress: { answered: 2, total: 2 },
      });
    vi.mocked(attemptService.retryEvaluation).mockResolvedValue({
      questionId: 84,
      score: 92,
      verdict: "correct",
      feedback: "Your definition is clear.",
      missingPoints: [],
      isCorrect: true,
    });
    vi.mocked(attemptService.complete).mockResolvedValue({
      attemptId: 41,
      status: "completed",
      score: 1.92,
      totalQuestions: 2,
      completedAt: "2026-03-01T10:05:00.000Z",
    });

    render(<AttemptRunnerPage />);

    expect(
      await screen.findByText("Which keyword declares a reassignable variable?"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("let"));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByText("let can be reassigned.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("What is a function?")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Your answer"), {
      target: { value: "A reusable block of code." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(
      await screen.findByText(
        "Your answer is saved. AI feedback is unavailable right now.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try feedback again" }));
    expect(await screen.findByText("Your definition is clear.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(await screen.findByRole("button", { name: "Complete attempt" }));
    expect(await screen.findByText("Practice complete")).toBeInTheDocument();
    expect(attemptService.complete).toHaveBeenCalledWith(41);
    expect(navigation.push).toHaveBeenCalledWith(
      "/student/attempts/41/result",
    );
  });

  it("resumes at the first unanswered question", async () => {
    vi.mocked(attemptService.getById).mockResolvedValue({
      attempt,
      answers: [
        {
          id: 1,
          questionId: 83,
          question: { id: 83, text: questions[0].questionText },
          selectedOption: { id: 2, text: "let" },
          freeTextAnswer: null,
          isCorrect: true,
          score: 1,
          feedback: null,
          hintsUsed: 0,
          explanation: "let can be reassigned.",
          answeredAt: "2026-03-01T10:01:00.000Z",
        },
      ],
    });
    vi.mocked(lessonService.startOrResumeAttempt).mockResolvedValue({
      ...startResponse,
      existingAnswers: { 83: 2 },
    });

    render(<AttemptRunnerPage />);

    expect(await screen.findByText("What is a function?")).toBeInTheDocument();
    expect(
      screen.queryByText("Which keyword declares a reassignable variable?"),
    ).not.toBeInTheDocument();
  });

  it("shows hints returned for the current question", async () => {
    vi.mocked(attemptService.requestHint).mockResolvedValue({
      questionId: 83,
      hintLevel: 1,
      hint: "Think about a block-scoped declaration.",
    });

    render(<AttemptRunnerPage />);
    await screen.findByText("Which keyword declares a reassignable variable?");
    fireEvent.click(screen.getByRole("button", { name: "Hint (0/3)" }));

    expect(
      await screen.findByText("Think about a block-scoped declaration."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Hint (1/3)" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(attemptService.requestHint).toHaveBeenCalledWith(41, 83, 1);
    });
  });
});
