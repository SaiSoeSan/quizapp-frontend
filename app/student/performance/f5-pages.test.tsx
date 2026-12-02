import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aiLearningService } from "@/services/aiLearningService";
import type {
  PerformanceAnalysisResponse,
  PracticeQuiz,
} from "@/types/aiLearning";
import StudentPerformancePage from "./page";
import StudentPracticeQuizPage from "../practice/page";

const route = vi.hoisted(() => ({ topic: "JavaScript arrays" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () =>
    new URLSearchParams(`?topic=${encodeURIComponent(route.topic)}`),
}));

vi.mock("@/services/aiLearningService", () => ({
  aiLearningService: {
    getPerformanceAnalysis: vi.fn(),
    generatePracticeQuiz: vi.fn(),
  },
}));

const analysis: PerformanceAnalysisResponse = {
  summary: "Arrays need a little more practice.",
  weakTopics: [{ topic: "JavaScript arrays", accuracy: 0.2, questionsAnswered: 5 }],
  strongTopics: [
    { topic: "JavaScript variables", accuracy: 0.9, questionsAnswered: 10 },
  ],
  recommendations: ["Practice filter and map."],
};

const practiceQuiz: PracticeQuiz = {
  topic: "JavaScript arrays",
  difficulty: "beginner",
  questions: [
    {
      question: "Which method selects matching items?",
      options: ["map", "filter", "reduce", "forEach"],
      correctAnswer: "filter",
      explanation: "filter returns matching items in a new array.",
    },
    {
      question: "Which method transforms every item?",
      options: ["find", "filter", "map", "some"],
      correctAnswer: "map",
      explanation: "map creates a new array from transformed items.",
    },
  ],
};

beforeEach(() => {
  route.topic = "JavaScript arrays";
  vi.clearAllMocks();
});

afterEach(cleanup);

describe("F5 performance and practice pages", () => {
  it("shows progress toward the minimum answer count", async () => {
    vi.mocked(aiLearningService.getPerformanceAnalysis).mockResolvedValue({
      status: "insufficient_data",
      minimumAnswers: 10,
      answered: 4,
    });

    render(<StudentPerformancePage />);

    expect(
      await screen.findByText(/Answer at least 10 questions to unlock your analysis/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/answered 4 of 10 questions/i)).toBeInTheDocument();
  });

  it("shows AI analysis and links practice from a weak topic only", async () => {
    vi.mocked(aiLearningService.getPerformanceAnalysis).mockResolvedValue(
      analysis,
    );

    render(<StudentPerformancePage />);

    expect(
      await screen.findByText("Arrays need a little more practice."),
    ).toBeInTheDocument();
    expect(screen.getByText("90% accuracy · 10 answers")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Practice this topic" }),
    ).toHaveAttribute(
      "href",
      "/student/practice?topic=JavaScript%20arrays",
    );
  });

  it("runs a temporary practice quiz with instant answer feedback and summary", async () => {
    vi.mocked(aiLearningService.getPerformanceAnalysis).mockResolvedValue(
      analysis,
    );
    vi.mocked(aiLearningService.generatePracticeQuiz).mockResolvedValue(
      practiceQuiz,
    );

    render(<StudentPracticeQuizPage />);

    expect(await screen.findByLabelText("Weak topic")).toHaveValue(
      "JavaScript arrays",
    );
    fireEvent.change(screen.getByLabelText("Number of questions"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create practice quiz" }));

    expect(
      await screen.findByText("Which method selects matching items?"),
    ).toBeInTheDocument();
    expect(aiLearningService.generatePracticeQuiz).toHaveBeenCalledWith(
      "JavaScript arrays",
      2,
    );

    fireEvent.click(screen.getByRole("radio", { name: "filter" }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByText("Nice work!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText("Which method transforms every item?"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "find" }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(
      await screen.findByText(
        "Not quite. The correct answer is map.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText("You got 1 of 2 questions right."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("This practice quiz was not saved to your history."),
    ).toBeInTheDocument();
  });

  it("only allows weak topics even when the query requests a strong topic", async () => {
    route.topic = "JavaScript variables";
    vi.mocked(aiLearningService.getPerformanceAnalysis).mockResolvedValue(
      analysis,
    );

    render(<StudentPracticeQuizPage />);

    const topicSelect = await screen.findByLabelText("Weak topic");
    expect(topicSelect).toHaveValue("JavaScript arrays");
    expect(topicSelect.querySelectorAll("option")).toHaveLength(1);
  });

  it("rejects a question count outside the supported range", async () => {
    vi.mocked(aiLearningService.getPerformanceAnalysis).mockResolvedValue(
      analysis,
    );

    render(<StudentPracticeQuizPage />);
    const countInput = await screen.findByLabelText("Number of questions");
    expect(countInput).toHaveAttribute("min", "1");
    expect(countInput).toHaveAttribute("max", "10");
    fireEvent.change(countInput, {
      target: { value: "11" },
    });
    const form = screen
      .getByRole("button", { name: "Create practice quiz" })
      .closest("form");
    if (!form) throw new Error("Practice quiz form was not rendered.");
    fireEvent.submit(form);

    expect(
      await screen.findByText(
        "Choose a weak topic and a question count from 1 to 10.",
      ),
    ).toBeInTheDocument();
    expect(aiLearningService.generatePracticeQuiz).not.toHaveBeenCalled();
  });

  it("rejects malformed practice quiz data before displaying the runner", async () => {
    vi.mocked(aiLearningService.getPerformanceAnalysis).mockResolvedValue(
      analysis,
    );
    vi.mocked(aiLearningService.generatePracticeQuiz).mockResolvedValue({
      ...practiceQuiz,
      questions: [
        {
          ...practiceQuiz.questions[0],
          options: ["map", "filter", "reduce"],
        },
      ],
    });

    render(<StudentPracticeQuizPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Create practice quiz" }),
    );

    expect(
      await screen.findByText(
        "The generated quiz could not be displayed. Please try again.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText("Which method selects matching items?"),
      ).not.toBeInTheDocument();
    });
  });
});
