import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { adminAuthoringService } from "@/services/adminAuthoringService";
import { lessonService } from "@/services/lessonService";
import type { AdminAuthoringQuestion } from "@/types/adminAuthoring";
import type { AdminLesson, AdminLessonQuestion } from "@/types/lesson";
import AdminLessonQuestionsPage from "./[lessonId]/questions/page";

const confirmation = vi.hoisted(() => ({ fire: vi.fn() }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ lessonId: "2" }),
}));

vi.mock("sweetalert2", () => ({ default: confirmation }));

vi.mock("@/services/adminAuthoringService", () => ({
  adminAuthoringService: {
    generateLessonQuestions: vi.fn(),
    saveReviewedQuestions: vi.fn(),
    regenerateQuestion: vi.fn(),
  },
}));

vi.mock("@/services/lessonService", () => ({
  lessonService: {
    listPublished: vi.fn(),
    getPublishedById: vi.fn(),
    startOrResumeAttempt: vi.fn(),
    listAdmin: vi.fn(),
    getAdminById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    listAdminQuestions: vi.fn(),
    createAdminQuestion: vi.fn(),
    updateAdminQuestion: vi.fn(),
    deleteAdminQuestion: vi.fn(),
  },
}));

const draftLesson: AdminLesson = {
  id: 2,
  title: "JavaScript Basics",
  description: "Core ideas.",
  videoUrl: null,
  topic: "JavaScript",
  defaultDifficulty: "beginner",
  status: "draft",
  publishedAt: null,
};

const existingQuestion: AdminLessonQuestion = {
  id: 21,
  lessonId: 2,
  questionText: "Which keyword declares a reassignable variable?",
  questionType: "multiple_choice",
  explanation: "let can be reassigned.",
  referenceAnswer: null,
  source: "manual",
  difficulty: "beginner",
  position: 1,
  options: [
    { id: 31, questionId: 21, optionText: "const", isCorrect: false, position: 1 },
    { id: 32, questionId: 21, optionText: "let", isCorrect: true, position: 2 },
    { id: 33, questionId: 21, optionText: "class", isCorrect: false, position: 3 },
    { id: 34, questionId: 21, optionText: "import", isCorrect: false, position: 4 },
  ],
};

const generatedQuestion: AdminAuthoringQuestion = {
  questionType: "multiple_choice",
  question: "Which keyword declares a reassignable variable?",
  options: ["const", "let", "class", "import"],
  correctAnswer: "let",
  explanation: "let declares a block-scoped variable that can be reassigned.",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(confirmation.fire).mockResolvedValue({ isConfirmed: true });
  vi.mocked(lessonService.getAdminById).mockResolvedValue(draftLesson);
  vi.mocked(lessonService.listAdminQuestions).mockResolvedValue([]);
  vi.mocked(adminAuthoringService.generateLessonQuestions).mockResolvedValue({
    lessonId: 2,
    topic: "JavaScript",
    difficulty: "beginner",
    questions: [generatedQuestion],
  });
  vi.mocked(adminAuthoringService.saveReviewedQuestions).mockResolvedValue({
    lessonId: 2,
    created: 1,
    questionIds: [30],
  });
});

afterEach(cleanup);

describe("F8 AI question authoring", () => {
  it("keeps generated drafts client-side, saves edited content, and refreshes the list", async () => {
    render(<AdminLessonQuestionsPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Generate questions" }),
    );
    expect(await screen.findByText("AI-generated. Review before saving."))
      .toBeInTheDocument();
    expect(adminAuthoringService.saveReviewedQuestions).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Question text"), {
      target: { value: "Edited question text?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update draft" }));
    expect(adminAuthoringService.saveReviewedQuestions).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Save selected (1)" }));
    await waitFor(() => {
      expect(adminAuthoringService.saveReviewedQuestions).toHaveBeenCalledWith(
        2,
        expect.objectContaining({
          source: "ai",
          difficulty: "beginner",
          questions: [
            expect.objectContaining({
              question: "Edited question text?",
              options: ["const", "let", "class", "import"],
              correctAnswer: "let",
            }),
          ],
        }),
      );
    });
    expect(await screen.findByText("Saved 1 question.")).toBeInTheDocument();
    expect(lessonService.listAdminQuestions).toHaveBeenCalledTimes(2);
  });

  it("retains drafts and surfaces bulk-save errors", async () => {
    vi.mocked(adminAuthoringService.saveReviewedQuestions).mockRejectedValue(
      new ApiError(409, "CONFLICT", "Bulk save failed"),
    );
    render(<AdminLessonQuestionsPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Generate questions" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Save selected (1)" }));

    expect(await screen.findByText("Bulk save failed")).toBeInTheDocument();
    expect(screen.getByText("AI-generated. Review before saving."))
      .toBeInTheDocument();
  });

  it("can edit and save a free-text draft without sending multiple-choice options", async () => {
    vi.mocked(adminAuthoringService.generateLessonQuestions).mockResolvedValue({
      lessonId: 2,
      topic: "JavaScript",
      difficulty: "beginner",
      questions: [
        {
          questionType: "free_text",
          question: "Explain how filter selects array items.",
          referenceAnswer: "It returns the items whose callback returns true.",
          explanation: "filter creates a new array from matching items.",
        },
      ],
    });
    render(<AdminLessonQuestionsPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Generate questions" }),
    );
    expect(await screen.findByText("AI-generated. Review before saving."))
      .toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Reference answer"), {
      target: { value: "It keeps values that pass the callback test." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Save selected (1)" }));

    await waitFor(() => {
      expect(adminAuthoringService.saveReviewedQuestions).toHaveBeenCalledWith(
        2,
        expect.objectContaining({
          questions: [
            expect.objectContaining({
              questionType: "free_text",
              question: "Explain how filter selects array items.",
              referenceAnswer: "It keeps values that pass the callback test.",
            }),
          ],
        }),
      );
    });
    const savedQuestion =
      vi.mocked(adminAuthoringService.saveReviewedQuestions).mock.calls[0]?.[1]
        .questions[0];
    expect(savedQuestion).not.toHaveProperty("options");
    expect(savedQuestion).not.toHaveProperty("correctAnswer");
  });

  it("discards a draft without calling the bulk-save endpoint", async () => {
    render(<AdminLessonQuestionsPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Generate questions" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Discard draft" }));

    expect(screen.queryByText("AI-generated. Review before saving."))
      .not.toBeInTheDocument();
    expect(adminAuthoringService.saveReviewedQuestions).not.toHaveBeenCalled();
  });

  it("previews a regeneration candidate and applies it with the normal update API", async () => {
    vi.mocked(lessonService.listAdminQuestions).mockResolvedValue([
      existingQuestion,
    ]);
    vi.mocked(lessonService.updateAdminQuestion).mockResolvedValue(
      existingQuestion,
    );
    vi.mocked(adminAuthoringService.regenerateQuestion).mockResolvedValue({
      questionId: existingQuestion.id,
      topic: "JavaScript",
      difficulty: "intermediate",
      question: {
        ...generatedQuestion,
        question: "What keyword permits reassignment?",
      },
    });
    render(<AdminLessonQuestionsPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Regenerate with AI" }),
    );
    fireEvent.change(screen.getByLabelText("Optional feedback (up to 300 characters)"), {
      target: { value: "Use a different wording." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate candidate" }));

    expect(
      await screen.findByRole("heading", {
        name: "What keyword permits reassignment?",
      }),
    ).toBeInTheDocument();
    expect(adminAuthoringService.regenerateQuestion).toHaveBeenCalledWith(
      existingQuestion.id,
      "unclear",
      "Use a different wording.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Use this" }));
    await waitFor(() => {
      expect(lessonService.updateAdminQuestion).toHaveBeenCalledWith(
        2,
        existingQuestion.id,
        expect.objectContaining({
          questionText: "What keyword permits reassignment?",
          difficulty: "intermediate",
          options: [
            { optionText: "const", isCorrect: false },
            { optionText: "let", isCorrect: true },
            { optionText: "class", isCorrect: false },
            { optionText: "import", isCorrect: false },
          ],
        }),
      );
    });
  });
});
