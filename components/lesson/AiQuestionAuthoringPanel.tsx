"use client";

import { useRef, useState, type FormEvent } from "react";
import Swal from "sweetalert2";
import ManualQuestionForm from "@/components/lesson/ManualQuestionForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FormField from "@/components/ui/FormField";
import { messageForApiError, toApiError } from "@/lib/api";
import { adminAuthoringService } from "@/services/adminAuthoringService";
import type {
  AdminAuthoringQuestion,
} from "@/types/adminAuthoring";
import type {
  AdminLessonQuestion,
  AdminQuestionWriteInput,
  LessonDifficulty,
  LessonQuestionType,
  LessonStatus,
} from "@/types/lesson";

interface DraftQuestion {
  id: number;
  difficulty: LessonDifficulty;
  question: AdminAuthoringQuestion;
  selected: boolean;
}

interface AiQuestionAuthoringPanelProps {
  lessonId: number;
  lessonStatus: LessonStatus;
  defaultDifficulty: LessonDifficulty | null;
  onQuestionsUpdated: () => void;
}

const difficulties: LessonDifficulty[] = [
  "beginner",
  "intermediate",
  "advanced",
];

const questionTypes: LessonQuestionType[] = ["multiple_choice", "free_text"];

const authoringErrorMessage = (error: unknown) => {
  const apiError = toApiError(error);
  const details = apiError.errors.map((item) => item.message).filter(Boolean);
  return details.length > 0
    ? `${messageForApiError(apiError)} ${details.join(" ")}`
    : messageForApiError(apiError);
};

const toEditorQuestion = (
  draft: DraftQuestion,
  lessonId: number,
  position: number,
): AdminLessonQuestion => ({
  id: draft.id,
  lessonId,
  questionText: draft.question.question,
  questionType: draft.question.questionType,
  explanation: draft.question.explanation || null,
  referenceAnswer: draft.question.referenceAnswer ?? null,
  source: "ai",
  difficulty: draft.difficulty,
  position,
  options: (draft.question.options ?? []).map((optionText, index) => ({
    id: draft.id * 10 + index,
    questionId: draft.id,
    optionText,
    isCorrect: optionText === draft.question.correctAnswer,
    position: index + 1,
  })),
});

const fromEditorQuestion = (
  data: AdminQuestionWriteInput,
): AdminAuthoringQuestion => {
  const question: AdminAuthoringQuestion = {
    questionType: data.questionType,
    question: data.questionText,
    explanation: data.explanation ?? "",
  };

  if (data.questionType === "multiple_choice") {
    question.options = data.options.map((option) => option.optionText);
    const correctAnswer = data.options.find(
      (option) => option.isCorrect,
    )?.optionText;
    if (correctAnswer) question.correctAnswer = correctAnswer;
  } else {
    question.referenceAnswer = data.referenceAnswer ?? "";
  }

  return question;
};

export default function AiQuestionAuthoringPanel({
  lessonId,
  lessonStatus,
  defaultDifficulty,
  onQuestionsUpdated,
}: AiQuestionAuthoringPanelProps) {
  const [numberOfQuestions, setNumberOfQuestions] = useState("5");
  const [difficulty, setDifficulty] = useState<LessonDifficulty>(
    defaultDifficulty ?? "beginner",
  );
  const [questionType, setQuestionType] =
    useState<LessonQuestionType>("multiple_choice");
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const nextDraftId = useRef(1);
  const canEdit = lessonStatus === "draft";

  const generateQuestions = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const count = Number(numberOfQuestions);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      setError("Choose between 1 and 20 questions.");
      return;
    }

    if (drafts.length > 0) {
      const confirmation = await Swal.fire({
        title: "Replace unsaved AI drafts?",
        text: "Generating a new batch will discard the current unsaved drafts.",
        showCancelButton: true,
        confirmButtonText: "Replace drafts",
        cancelButtonText: "Keep drafts",
      });
      if (!confirmation.isConfirmed) return;
    }

    setError(null);
    setSuccess(null);
    setElapsedSeconds(0);
    setGenerating(true);
    const timer = window.setInterval(
      () => setElapsedSeconds((seconds) => seconds + 1),
      1000,
    );

    try {
      const result = await adminAuthoringService.generateLessonQuestions(
        lessonId,
        { numberOfQuestions: count, difficulty, questionType },
      );
      setDrafts(
        result.questions.map((question) => ({
          id: nextDraftId.current++,
          difficulty: result.difficulty,
          question,
          selected: true,
        })),
      );
      setSuccess(
        `Generated ${result.questions.length} draft question${result.questions.length === 1 ? "" : "s"}. Review them before saving.`,
      );
    } catch (requestError) {
      setError(authoringErrorMessage(requestError));
    } finally {
      window.clearInterval(timer);
      setGenerating(false);
    }
  };

  const saveSelected = async () => {
    const selectedDrafts = drafts.filter((draft) => draft.selected);
    if (selectedDrafts.length === 0) return;

    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const result = await adminAuthoringService.saveReviewedQuestions(
        lessonId,
        {
          source: "ai",
          difficulty: selectedDrafts[0].difficulty,
          questions: selectedDrafts.map((draft) => draft.question),
        },
      );
      const savedIds = new Set(selectedDrafts.map((draft) => draft.id));
      setDrafts((current) =>
        current.filter((draft) => !savedIds.has(draft.id)),
      );
      setSuccess(
        `Saved ${result.created} question${result.created === 1 ? "" : "s"}.`,
      );
      onQuestionsUpdated();
    } catch (requestError) {
      setError(authoringErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const updateDraft = (id: number, data: AdminQuestionWriteInput) => {
    setDrafts((current) =>
      current.map((draft) =>
        draft.id === id
          ? { ...draft, question: fromEditorQuestion(data) }
          : draft,
      ),
    );
  };

  return (
    <section className="mb-6 space-y-4" aria-labelledby="ai-authoring-heading">
      <Card>
        <div className="space-y-4">
          <div>
            <h2
              id="ai-authoring-heading"
              className="text-xl font-semibold text-[var(--text-primary)]"
            >
              AI question authoring
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              AI suggestions remain drafts in this browser until you save them.
            </p>
          </div>

          {!canEdit && (
            <Alert variant="info">
              Unpublish this lesson before generating or saving AI questions.
            </Alert>
          )}
          {error && <Alert>{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}

          <form
            onSubmit={(event) => void generateQuestions(event)}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <FormField
              label="Number of questions"
              name="ai-question-count"
              type="number"
              min={1}
              max={20}
              step={1}
              value={numberOfQuestions}
              onChange={(event) => setNumberOfQuestions(event.target.value)}
              disabled={!canEdit || generating || saving}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="ai-question-difficulty"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Difficulty
              </label>
              <select
                id="ai-question-difficulty"
                value={difficulty}
                onChange={(event) => {
                  const selected = difficulties.find(
                    (item) => item === event.target.value,
                  );
                  if (selected) setDifficulty(selected);
                }}
                disabled={!canEdit || generating || saving}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {difficulties.map((item) => (
                  <option key={item} value={item}>
                    {item[0].toUpperCase() + item.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="ai-question-type"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Generated question type
              </label>
              <select
                id="ai-question-type"
                value={questionType}
                onChange={(event) => {
                  const selected = questionTypes.find(
                    (item) => item === event.target.value,
                  );
                  if (selected) setQuestionType(selected);
                }}
                disabled={!canEdit || generating || saving}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="multiple_choice">Multiple choice</option>
                <option value="free_text">Free text</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button
                type="submit"
                loading={generating}
                disabled={!canEdit || saving}
                className="w-full"
              >
                {generating
                  ? `Generating (${elapsedSeconds}s)`
                  : "Generate questions"}
              </Button>
            </div>
          </form>
        </div>
      </Card>

      {drafts.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Generated drafts ({drafts.length})
            </h3>
            <Button
              onClick={() => void saveSelected()}
              loading={saving}
              disabled={!canEdit || generating || !drafts.some((draft) => draft.selected)}
            >
              Save selected ({drafts.filter((draft) => draft.selected).length})
            </Button>
          </div>

          {drafts.map((draft, index) => (
            <Card key={draft.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-purple-900">
                  AI-generated. Review before saving.
                </p>
                <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={draft.selected}
                    onChange={(event) =>
                      setDrafts((current) =>
                        current.map((item) =>
                          item.id === draft.id
                            ? { ...item, selected: event.target.checked }
                            : item,
                        ),
                      )
                    }
                    disabled={saving || generating}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                  Select to save
                </label>
              </div>
              <ManualQuestionForm
                key={`${draft.id}-${draft.question.questionType}`}
                initialData={toEditorQuestion(draft, lessonId, index + 1)}
                defaultDifficulty={draft.difficulty}
                submitLabel="Update draft"
                cancelLabel="Discard draft"
                showDifficulty={false}
                bulkAiDraft
                disabled={saving || generating}
                onSubmit={async (data) => updateDraft(draft.id, data)}
                onCancel={() =>
                  setDrafts((current) =>
                    current.filter((item) => item.id !== draft.id),
                  )
                }
              />
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
