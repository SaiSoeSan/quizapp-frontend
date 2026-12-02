import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { AdminLesson, AdminLessonQuestion } from "@/types/lesson";
import type { AdminLessonAnalytics } from "@/types/adminAnalytics";
import LessonPublishPanel from "@/components/lesson/LessonPublishPanel";
import AdminLessonAnalyticsPage from "./[lessonId]/analytics/page";
import AdminLessonQuestionsPage from "./[lessonId]/questions/page";

vi.mock("next/navigation", () => ({
  useParams: () => ({ lessonId: "2" }),
}));

vi.mock("@/services/lessonService", () => ({
  lessonService: {
    listPublished: vi.fn(),
    getPublishedById: vi.fn(),
    startOrResumeAttempt: vi.fn(),
    listAdmin: vi.fn(),
    getAdminById: vi.fn(),
    publishAdminLesson: vi.fn(),
    unpublishAdminLesson: vi.fn(),
    getAdminLessonAnalytics: vi.fn(),
    listAdminQuestions: vi.fn(),
    createAdminQuestion: vi.fn(),
    updateAdminQuestion: vi.fn(),
    deleteAdminQuestion: vi.fn(),
  },
}));

const draftLesson: AdminLesson = {
  id: 2,
  title: "JavaScript Basics",
  description: "Core concepts.",
  videoUrl: null,
  topic: "JavaScript",
  defaultDifficulty: "beginner",
  status: "draft",
  publishedAt: null,
};

const question = (
  id: number,
  position: number,
  questionText: string,
): AdminLessonQuestion => ({
  id,
  lessonId: 2,
  questionText,
  questionType: "multiple_choice",
  explanation: null,
  referenceAnswer: null,
  source: "manual",
  difficulty: "beginner",
  position,
  options: [
    { id: id * 10 + 1, questionId: id, optionText: "Wrong", isCorrect: false, position: 1 },
    { id: id * 10 + 2, questionId: id, optionText: "Correct", isCorrect: true, position: 2 },
    { id: id * 10 + 3, questionId: id, optionText: "Other A", isCorrect: false, position: 3 },
    { id: id * 10 + 4, questionId: id, optionText: "Other B", isCorrect: false, position: 4 },
  ],
});

const questions = [
  question(21, 1, "Which option is usually missed?"),
  question(22, 2, "Which option is usually chosen?"),
];

const analytics: AdminLessonAnalytics = {
  lessonId: 2,
  attempts: { started: 8, completed: 6 },
  averageScore: 0.72,
  questions: [
    {
      questionId: 21,
      accuracy: 0.25,
      answered: 4,
      optionDistribution: [
        { optionId: 211, count: 3 },
        { optionId: 212, count: 1 },
      ],
    },
    {
      questionId: 22,
      accuracy: 0.8,
      answered: 5,
      optionDistribution: [{ optionId: 222, count: 4 }],
    },
  ],
  mostMissed: [21],
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe("F9 publish workflow", () => {
  it("shows server readiness problems with links to affected questions", async () => {
    vi.mocked(lessonService.publishAdminLesson).mockRejectedValue(
      new ApiError(409, "LESSON_NOT_READY", "Lesson is not ready to publish", [
        {
          questionId: 21,
          message: "Exactly one option must be correct",
        },
      ]),
    );
    render(
      <LessonPublishPanel
        lesson={draftLesson}
        questions={[question(21, 1, "Needs correction")]}
        onLessonChanged={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));

    expect(
      await screen.findByText("Lesson is not ready to publish"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Exactly one option must be correct"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open question 21" }),
    ).toHaveAttribute("href", "/admin/lessons/2/questions#question-21");
  });

  it("always offers unpublish for published lessons", async () => {
    const publishedLesson = { ...draftLesson, status: "published" as const };
    vi.mocked(lessonService.unpublishAdminLesson).mockResolvedValue({
      ...publishedLesson,
      status: "draft",
    });
    const onLessonChanged = vi.fn();
    render(
      <LessonPublishPanel
        lesson={publishedLesson}
        questions={questions}
        onLessonChanged={onLessonChanged}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));
    await waitFor(() => {
      expect(lessonService.unpublishAdminLesson).toHaveBeenCalledWith(2);
      expect(onLessonChanged).toHaveBeenCalledWith(
        expect.objectContaining({ status: "draft" }),
      );
    });
  });
});

describe("F9 lesson analytics", () => {
  it("shows aggregate metrics, sortable question rows, distributions, and regenerate links", async () => {
    vi.mocked(lessonService.getAdminById).mockResolvedValue(draftLesson);
    vi.mocked(lessonService.listAdminQuestions).mockResolvedValue(questions);
    vi.mocked(lessonService.getAdminLessonAnalytics).mockResolvedValue(analytics);
    render(<AdminLessonAnalyticsPage />);

    expect(
      await screen.findByRole("heading", { name: "Lesson analytics" }),
    ).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("72%")).toBeInTheDocument();
    expect(screen.getByText("Most missed")).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "3 responses for Wrong" }))
      .toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Regenerate this question" }),
    ).toHaveAttribute(
      "href",
      "/admin/lessons/2/questions?regenerate=21#question-21",
    );

    const rows = screen.getAllByRole("rowheader");
    expect(rows[0]).toHaveTextContent("Which option is usually missed?");
    fireEvent.click(screen.getByRole("button", { name: /^Accuracy/ }));
    await waitFor(() => {
      expect(screen.getAllByRole("rowheader")[0]).toHaveTextContent(
        "Which option is usually missed?",
      );
    });
    fireEvent.click(screen.getByRole("button", { name: /^Accuracy/ }));
    await waitFor(() => {
      expect(screen.getAllByRole("rowheader")[0]).toHaveTextContent(
        "Which option is usually chosen?",
      );
    });
    expect(
      screen.getByText("Aggregated responses only; no student-level data is shown."),
    ).toBeInTheDocument();
  });

  it("opens the regeneration panel from a low-accuracy analytics link", async () => {
    vi.mocked(lessonService.getAdminById).mockResolvedValue(draftLesson);
    vi.mocked(lessonService.listAdminQuestions).mockResolvedValue([questions[0]]);
    window.history.replaceState(
      {},
      "",
      "/admin/lessons/2/questions?regenerate=21#question-21",
    );
    render(<AdminLessonQuestionsPage />);

    expect(
      await screen.findByRole("heading", { name: "Regenerate question" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Generate candidate" }),
    ).toBeInTheDocument();
  });
});
