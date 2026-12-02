import { describe, expect, it } from "vitest";
import { getPublishReadinessProblems } from "./lessonReadiness";
import type { AdminLessonQuestion } from "@/types/lesson";

const question: AdminLessonQuestion = {
  id: 8,
  lessonId: 2,
  questionText: "Which keyword allows reassignment?",
  questionType: "multiple_choice",
  explanation: null,
  referenceAnswer: null,
  source: "manual",
  difficulty: "beginner",
  position: 1,
  options: [
    { id: 1, questionId: 8, optionText: "const", isCorrect: false, position: 1 },
    { id: 2, questionId: 8, optionText: "let", isCorrect: true, position: 2 },
    { id: 3, questionId: 8, optionText: "class", isCorrect: false, position: 3 },
    { id: 4, questionId: 8, optionText: "import", isCorrect: false, position: 4 },
  ],
};

describe("publish readiness", () => {
  it("reports lesson and question problems using backend-compatible messages", () => {
    const problems = getPublishReadinessProblems(
      { title: " ", description: "" },
      [
        {
          ...question,
          options: question.options.map((option) => ({
            ...option,
            isCorrect: false,
          })),
        },
      ],
    );

    expect(problems).toEqual([
      { questionId: null, problem: "Lesson title is required" },
      { questionId: null, problem: "Lesson description is required" },
      { questionId: 8, problem: "Exactly one option must be correct" },
    ]);
  });

  it("requires at least one valid question and accepts valid content", () => {
    expect(
      getPublishReadinessProblems(
        { title: "Lesson", description: "Lesson description" },
        [],
      ),
    ).toContainEqual({
      questionId: null,
      problem: "At least one question is required",
    });
    expect(
      getPublishReadinessProblems(
        { title: "Lesson", description: "Lesson description" },
        [question],
      ),
    ).toEqual([]);
  });
});
