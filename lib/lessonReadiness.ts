import type { AdminLesson, AdminLessonQuestion } from "@/types/lesson";

export interface PublishReadinessProblem {
  questionId: number | null;
  problem: string;
}

export const getPublishReadinessProblems = (
  lesson: Pick<AdminLesson, "title" | "description">,
  questions: AdminLessonQuestion[],
): PublishReadinessProblem[] => {
  const problems: PublishReadinessProblem[] = [];
  if (!lesson.title.trim()) {
    problems.push({ questionId: null, problem: "Lesson title is required" });
  }
  if (!lesson.description?.trim()) {
    problems.push({
      questionId: null,
      problem: "Lesson description is required",
    });
  }
  if (questions.length === 0) {
    problems.push({
      questionId: null,
      problem: "At least one question is required",
    });
    return problems;
  }

  for (const question of questions) {
    const addProblem = (problem: string) =>
      problems.push({ questionId: question.id, problem });
    if (!question.questionText.trim()) {
      addProblem("Question text is required");
    }

    if (question.questionType === "multiple_choice") {
      if (question.options.length !== 4) {
        addProblem("Multiple-choice questions require exactly four options");
        continue;
      }
      const optionTexts = question.options.map((option) =>
        option.optionText.trim(),
      );
      if (optionTexts.some((optionText) => !optionText)) {
        addProblem("Every option must have non-empty text");
      }
      if (
        new Set(optionTexts.map((optionText) => optionText.toLowerCase())).size !==
        optionTexts.length
      ) {
        addProblem("Options must be unique");
      }
      if (question.options.filter((option) => option.isCorrect).length !== 1) {
        addProblem("Exactly one option must be correct");
      }
    } else if (question.questionType === "free_text") {
      if (!question.referenceAnswer?.trim()) {
        addProblem("Free-text questions require a reference answer");
      }
      if (question.options.length > 0) {
        addProblem("Free-text questions cannot have options");
      }
    } else {
      addProblem("Question type must be multiple_choice or free_text");
    }
  }

  return problems;
};
