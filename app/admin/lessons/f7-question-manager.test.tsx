import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import Swal from "sweetalert2";
import { lessonService } from "@/services/lessonService";
import type {
  AdminLesson,
  AdminLessonQuestion,
} from "@/types/lesson";
import AdminLessonQuestionsPage from "./[lessonId]/questions/page";

const confirmation = vi.hoisted(() => ({ fire: vi.fn() }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ lessonId: "2" }),
}));

vi.mock("sweetalert2", () => ({ default: confirmation }));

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

const freeTextQuestion: AdminLessonQuestion = {
  id: 20,
  lessonId: 2,
  questionText: "Explain what a variable is.",
  questionType: "free_text",
  explanation: "Variables store values.",
  referenceAnswer: "A named place that stores a value.",
  source: "manual",
  difficulty: "beginner",
  position: 1,
  options: [],
};

const multipleChoiceQuestion: AdminLessonQuestion = {
  id: 21,
  lessonId: 2,
  questionText: "Which keyword declares a reassignable variable?",
  questionType: "multiple_choice",
  explanation: "let can be reassigned.",
  referenceAnswer: null,
  source: "ai",
  difficulty: "intermediate",
  position: 2,
  options: [
    { id: 31, questionId: 21, optionText: "const", isCorrect: false, position: 1 },
    { id: 32, questionId: 21, optionText: "let", isCorrect: true, position: 2 },
    { id: 33, questionId: 21, optionText: "class", isCorrect: false, position: 3 },
    { id: 34, questionId: 21, optionText: "import", isCorrect: false, position: 4 },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(confirmation.fire).mockResolvedValue({ isConfirmed: true });
  vi.mocked(lessonService.getAdminById).mockResolvedValue(draftLesson);
  vi.mocked(lessonService.listAdminQuestions).mockResolvedValue([
    multipleChoiceQuestion,
    freeTextQuestion,
  ]);
});

afterEach(cleanup);

const openQuestionCard = (questionText: string) => {
  const heading = screen.getByRole("heading", { name: questionText });
  const card = heading.closest("section");
  if (!card) throw new Error("Question card was not rendered.");
  return within(card);
};

describe("F7 admin question manager", () => {
  it("displays questions in position order with type, source, and difficulty", async () => {
    render(<AdminLessonQuestionsPage />);

    const first = await screen.findByRole("heading", {
      name: "Explain what a variable is.",
    });
    const second = screen.getByRole("heading", {
      name: "Which keyword declares a reassignable variable?",
    });
    expect(
      first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText("manual")).toBeInTheDocument();
    expect(screen.getByText("ai")).toBeInTheDocument();
    expect(
      openQuestionCard(
        "Which keyword declares a reassignable variable?",
      ).getByText(/Position 2 · Multiple choice/),
    ).toBeInTheDocument();
    expect(
      openQuestionCard("Explain what a variable is.").getByText(
        /Position 1 · Free text/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Correct answer")).toBeInTheDocument();
  });

  it("validates and creates a manual multiple-choice question", async () => {
    vi.mocked(lessonService.createAdminQuestion).mockResolvedValue({
      ...multipleChoiceQuestion,
      id: 22,
      questionText: "What does const declare?",
    });

    render(<AdminLessonQuestionsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Add question" }));

    const submitButtons = screen.getAllByRole("button", {
      name: "Add question",
    });
    const submit = submitButtons[submitButtons.length - 1];
    if (!submit) throw new Error("Question submit button was not rendered.");
    const form = submit.closest("form");
    if (!form) throw new Error("Question form was not rendered.");
    fireEvent.submit(form);

    expect(
      await screen.findByText("Question text is required."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Every option must have non-empty text."),
    ).toBeInTheDocument();
    expect(lessonService.createAdminQuestion).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Question text"), {
      target: { value: "What does const declare?" },
    });
    ["A", "B", "C", "D"].forEach((option, index) => {
      fireEvent.change(screen.getByLabelText(`Option ${index + 1}`), {
        target: { value: option },
      });
    });
    fireEvent.click(screen.getByRole("radio", { name: "Mark option 2 as correct" }));
    fireEvent.click(submit);

    await waitFor(() => {
      expect(lessonService.createAdminQuestion).toHaveBeenCalledWith(
        2,
        expect.objectContaining({
          questionText: "What does const declare?",
          questionType: "multiple_choice",
          referenceAnswer: null,
          difficulty: "beginner",
          options: [
            { optionText: "A", isCorrect: false },
            { optionText: "B", isCorrect: true },
            { optionText: "C", isCorrect: false },
            { optionText: "D", isCorrect: false },
          ],
        }),
      );
    });
  });

  it("checks duplicate choices, a single correct answer, and free-text reference", async () => {
    render(<AdminLessonQuestionsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Add question" }));
    fireEvent.change(screen.getByLabelText("Question text"), {
      target: { value: "Choose an option." },
    });
    expect(screen.getByLabelText("Question text")).toHaveAttribute(
      "maxLength",
      "255",
    );
    ["Same", "Same", "C", "D"].forEach((option, index) => {
      fireEvent.change(screen.getByLabelText(`Option ${index + 1}`), {
        target: { value: option },
      });
    });

    const form = screen.getByLabelText("Question text").closest("form");
    if (!form) throw new Error("Question form was not rendered.");
    fireEvent.submit(form);
    expect(await screen.findByText("Options must be unique.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Option 2"), {
      target: { value: "B" },
    });
    fireEvent.submit(form);
    expect(
      await screen.findByText("Select exactly one correct option."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Question type"), {
      target: { value: "free_text" },
    });
    expect(screen.getByLabelText("Reference answer")).toHaveAttribute(
      "maxLength",
      "2000",
    );
    fireEvent.submit(form);
    expect(
      await screen.findByText("A reference answer is required."),
    ).toBeInTheDocument();
    expect(lessonService.createAdminQuestion).not.toHaveBeenCalled();
  });

  it("edits a free-text answer and sends no multiple-choice options", async () => {
    vi.mocked(lessonService.updateAdminQuestion).mockResolvedValue({
      ...freeTextQuestion,
      referenceAnswer: "A named storage location for a value.",
    });

    render(<AdminLessonQuestionsPage />);
    const card = await screen.findByRole("heading", {
      name: "Explain what a variable is.",
    });
    const section = card.closest("section");
    if (!section) throw new Error("Question card was not rendered.");
    fireEvent.click(within(section).getByRole("button", { name: "Edit" }));

    fireEvent.change(screen.getByLabelText("Reference answer"), {
      target: { value: "A named storage location for a value." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save question" }));

    await waitFor(() => {
      expect(lessonService.updateAdminQuestion).toHaveBeenCalledWith(
        2,
        20,
        expect.objectContaining({
          questionType: "free_text",
          referenceAnswer: "A named storage location for a value.",
        }),
      );
      expect(
        vi.mocked(lessonService.updateAdminQuestion).mock.calls[0]?.[2],
      ).not.toHaveProperty("options");
    });
  });

  it("displays backend question-integrity errors", async () => {
    vi.mocked(lessonService.createAdminQuestion).mockRejectedValue(
      new ApiError(422, "VALIDATION_FAILED", "Validation failed", [
        { message: "Options must be unique" },
      ]),
    );

    render(<AdminLessonQuestionsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Add question" }));
    fireEvent.change(screen.getByLabelText("Question text"), {
      target: { value: "Choose an option." },
    });
    ["A", "B", "C", "D"].forEach((option, index) => {
      fireEvent.change(screen.getByLabelText(`Option ${index + 1}`), {
        target: { value: option },
      });
    });
    fireEvent.click(screen.getByRole("radio", { name: "Mark option 1 as correct" }));
    fireEvent.click(
      screen.getAllByRole("button", { name: "Add question" }).at(-1)!,
    );

    expect(
      await screen.findByText(/Options must be unique/),
    ).toBeInTheDocument();
  });

  it("shows a delete conflict without removing the question", async () => {
    vi.mocked(lessonService.deleteAdminQuestion).mockRejectedValue(
      new ApiError(
        409,
        "QUESTION_HAS_ANSWERS",
        "A question with recorded answers cannot be deleted",
      ),
    );

    render(<AdminLessonQuestionsPage />);
    const question = await screen.findByRole("heading", {
      name: "Explain what a variable is.",
    });
    fireEvent.click(
      openQuestionCard(question.textContent || "").getByRole("button", {
        name: "Delete",
      }),
    );

    expect(
      await screen.findByText(
        "A question with recorded answers cannot be deleted",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: question.textContent || "" }))
      .toBeInTheDocument();
    expect(lessonService.deleteAdminQuestion).toHaveBeenCalledWith(2, 20);
    expect(Swal.fire).toHaveBeenCalled();
  });

  it("disables question changes for a published lesson", async () => {
    vi.mocked(lessonService.getAdminById).mockResolvedValue({
      ...draftLesson,
      status: "published",
    });

    render(<AdminLessonQuestionsPage />);

    expect(
      await screen.findByText(/Unpublish to edit questions/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add question" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
