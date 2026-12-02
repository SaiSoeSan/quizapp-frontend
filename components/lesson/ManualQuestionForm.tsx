"use client";

import { useId, useState, type FormEvent } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FormField from "@/components/ui/FormField";
import { messageForApiError, toApiError } from "@/lib/api";
import type {
  AdminLessonQuestion,
  AdminQuestionOptionInput,
  AdminQuestionWriteInput,
  LessonDifficulty,
  LessonQuestionType,
} from "@/types/lesson";

const OPTION_COUNT = 4;
const QUESTION_TEXT_LIMIT = 255;
const OPTION_TEXT_LIMIT = 255;
const REFERENCE_ANSWER_LIMIT = 2000;
const EXPLANATION_LIMIT = 1000;
const BULK_AI_OPTION_TEXT_LIMIT = 200;

type QuestionField =
  | "questionText"
  | "referenceAnswer"
  | "explanation"
  | "difficulty"
  | "options";
type FieldErrors = Partial<Record<QuestionField, string>>;

interface ManualQuestionFormProps {
  initialData?: AdminLessonQuestion;
  defaultDifficulty: LessonDifficulty | null;
  submitLabel: string;
  onSubmit: (data: AdminQuestionWriteInput) => Promise<void>;
  onCancel: () => void;
  disabled?: boolean;
  showDifficulty?: boolean;
  cancelLabel?: string;
  bulkAiDraft?: boolean;
}

const emptyOptions = (): AdminQuestionOptionInput[] =>
  Array.from({ length: OPTION_COUNT }, () => ({
    optionText: "",
    isCorrect: false,
  }));

export default function ManualQuestionForm({
  initialData,
  defaultDifficulty,
  submitLabel,
  onSubmit,
  onCancel,
  disabled = false,
  showDifficulty = true,
  cancelLabel = "Cancel",
  bulkAiDraft = false,
}: ManualQuestionFormProps) {
  const formId = useId();
  const optionTextLimit = bulkAiDraft
    ? BULK_AI_OPTION_TEXT_LIMIT
    : OPTION_TEXT_LIMIT;
  const explanationLimit = bulkAiDraft ? EXPLANATION_LIMIT : undefined;
  const [questionText, setQuestionText] = useState(
    initialData?.questionText ?? "",
  );
  const [questionType, setQuestionType] = useState<LessonQuestionType>(
    initialData?.questionType ?? "multiple_choice",
  );
  const [referenceAnswer, setReferenceAnswer] = useState(
    initialData?.referenceAnswer ?? "",
  );
  const [explanation, setExplanation] = useState(
    initialData?.explanation ?? "",
  );
  const [difficulty, setDifficulty] = useState<LessonDifficulty | "">(
    initialData
      ? initialData.difficulty ?? ""
      : defaultDifficulty ?? "",
  );
  const [options, setOptions] = useState<AdminQuestionOptionInput[]>(() => {
    if (initialData?.questionType !== "multiple_choice") return emptyOptions();
    return Array.from({ length: OPTION_COUNT }, (_, index) => ({
      optionText: initialData.options[index]?.optionText ?? "",
      isCorrect: initialData.options[index]?.isCorrect ?? false,
    }));
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateOption = (
    index: number,
    changes: Partial<AdminQuestionOptionInput>,
  ) => {
    setOptions((current) =>
      current.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...changes } : option,
      ),
    );
    setFieldErrors((current) => ({ ...current, options: undefined }));
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!questionText.trim()) {
      errors.questionText = "Question text is required.";
    } else if (questionText.trim().length > QUESTION_TEXT_LIMIT) {
      errors.questionText = `Question text must be ${QUESTION_TEXT_LIMIT} characters or fewer.`;
    }

    if (questionType === "multiple_choice") {
      if (options.length !== OPTION_COUNT) {
        errors.options = "A multiple-choice question needs exactly four options.";
      } else {
        const optionTexts = options.map((option) => option.optionText.trim());
        if (optionTexts.some((text) => !text)) {
          errors.options = "Every option must have non-empty text.";
        } else if (optionTexts.some((text) => text.length > optionTextLimit)) {
          errors.options = `Each option must be ${optionTextLimit} characters or fewer.`;
        } else if (
          new Set(optionTexts.map((text) => text.toLowerCase())).size !==
          OPTION_COUNT
        ) {
          errors.options = "Options must be unique.";
        } else if (options.filter((option) => option.isCorrect).length !== 1) {
          errors.options = "Select exactly one correct option.";
        }
      }
    } else if (!referenceAnswer.trim()) {
      errors.referenceAnswer = "A reference answer is required.";
    } else if (referenceAnswer.trim().length > REFERENCE_ANSWER_LIMIT) {
      errors.referenceAnswer = `Reference answer must be ${REFERENCE_ANSWER_LIMIT} characters or fewer.`;
    }

    if (
      explanationLimit &&
      explanation.trim().length > explanationLimit
    ) {
      errors.explanation = `Explanation must be ${explanationLimit} characters or fewer.`;
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please correct the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSaving(true);
    try {
      await onSubmit({
        questionText: questionText.trim(),
        questionType,
        explanation: explanation.trim() || null,
        referenceAnswer:
          questionType === "free_text" ? referenceAnswer.trim() : null,
        difficulty: difficulty || null,
        options:
          questionType === "multiple_choice"
            ? options.map((option) => ({
                optionText: option.optionText.trim(),
                isCorrect: option.isCorrect,
              }))
            : [],
      });
    } catch (requestError) {
      const apiError = toApiError(requestError);
      const nextErrors: FieldErrors = {};
      for (const error of apiError.errors) {
        if (
          error.field === "questionText" ||
          error.field === "referenceAnswer" ||
          error.field === "explanation" ||
          error.field === "difficulty"
        ) {
          nextErrors[error.field] = error.message;
        } else if (error.field?.startsWith("options")) {
          nextErrors.options = error.message;
        }
      }
      setFieldErrors(nextErrors);
      const backendMessages = apiError.errors
        .map((error) => error.message)
        .filter(Boolean);
      setFormError(
        backendMessages.length > 0
          ? `${messageForApiError(apiError)} ${backendMessages.join(" ")}`
          : messageForApiError(apiError),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTypeChange = (value: string) => {
    if (value === "multiple_choice" || value === "free_text") {
      setQuestionType(value);
      setFieldErrors((current) => ({
        ...current,
        options: undefined,
        referenceAnswer: undefined,
      }));
    }
  };

  const handleDifficultyChange = (value: string) => {
    if (
      value === "" ||
      value === "beginner" ||
      value === "intermediate" ||
      value === "advanced"
    ) {
      setDifficulty(value);
      setFieldErrors((current) => ({ ...current, difficulty: undefined }));
    }
  };

  const isDisabled = disabled || saving;

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && <Alert>{formError}</Alert>}

        <FormField
          label="Question text"
          name="questionText"
          id={`${formId}-question-text`}
          value={questionText}
          onChange={(event) => {
            setQuestionText(event.target.value);
            setFieldErrors((current) => ({
              ...current,
              questionText: undefined,
            }));
          }}
          error={fieldErrors.questionText}
          maxLength={QUESTION_TEXT_LIMIT}
          aria-required="true"
          disabled={isDisabled}
        />

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-question-type`}
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Question type
          </label>
          <select
            id={`${formId}-question-type`}
            value={questionType}
            onChange={(event) => handleTypeChange(event.target.value)}
            disabled={isDisabled}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="multiple_choice">Multiple choice</option>
            <option value="free_text">Free text</option>
          </select>
        </div>

        {questionType === "multiple_choice" ? (
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-[var(--text-primary)]">
              Options — select the correct answer
            </legend>
            {options.map((option, index) => (
              <div key={index} className="flex items-start gap-3">
                <input
                  type="radio"
                  name={`${formId}-correct-option`}
                  aria-label={`Mark option ${index + 1} as correct`}
                  checked={option.isCorrect}
                  onChange={() => {
                    setOptions((current) =>
                      current.map((item, itemIndex) => ({
                        ...item,
                        isCorrect: itemIndex === index,
                      })),
                    );
                    setFieldErrors((current) => ({
                      ...current,
                      options: undefined,
                    }));
                  }}
                  disabled={isDisabled}
                  className="mt-3 h-4 w-4 accent-[var(--brand)]"
                />
                <div className="min-w-0 flex-1">
                  <FormField
                    label={`Option ${index + 1}`}
                    name={`option-${index + 1}`}
                    id={`${formId}-option-${index + 1}`}
                    value={option.optionText}
                    onChange={(event) =>
                      updateOption(index, { optionText: event.target.value })
                    }
                    maxLength={optionTextLimit}
                    aria-required="true"
                    disabled={isDisabled}
                  />
                </div>
              </div>
            ))}
            {fieldErrors.options && (
              <p className="text-sm text-red-700" role="alert">
                {fieldErrors.options}
              </p>
            )}
          </fieldset>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-reference-answer`}
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Reference answer
            </label>
            <textarea
              id={`${formId}-reference-answer`}
              name="referenceAnswer"
              rows={4}
              maxLength={REFERENCE_ANSWER_LIMIT}
              value={referenceAnswer}
              onChange={(event) => {
                setReferenceAnswer(event.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  referenceAnswer: undefined,
                }));
              }}
              aria-invalid={Boolean(fieldErrors.referenceAnswer)}
              aria-describedby={
                fieldErrors.referenceAnswer
                  ? `${formId}-reference-answer-error`
                  : undefined
              }
              aria-required="true"
              disabled={isDisabled}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
            />
            {fieldErrors.referenceAnswer && (
              <p
                id={`${formId}-reference-answer-error`}
                className="text-sm text-red-700"
              >
                {fieldErrors.referenceAnswer}
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-question-explanation`}
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Explanation (optional)
          </label>
          <textarea
            id={`${formId}-question-explanation`}
            name="explanation"
            rows={3}
            maxLength={explanationLimit}
            value={explanation}
            onChange={(event) => {
              setExplanation(event.target.value);
              setFieldErrors((current) => ({
                ...current,
                explanation: undefined,
              }));
            }}
            aria-invalid={Boolean(fieldErrors.explanation)}
            aria-describedby={
              fieldErrors.explanation
                ? `${formId}-question-explanation-error`
                : undefined
            }
            disabled={isDisabled}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
          />
          {fieldErrors.explanation && (
            <p
              id={`${formId}-question-explanation-error`}
              className="text-sm text-red-700"
            >
              {fieldErrors.explanation}
            </p>
          )}
        </div>

        {showDifficulty && (
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-question-difficulty`}
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Difficulty
            </label>
            <select
              id={`${formId}-question-difficulty`}
              value={difficulty}
              onChange={(event) => handleDifficultyChange(event.target.value)}
              disabled={isDisabled}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {defaultDifficulty
                  ? `Use lesson default (${defaultDifficulty})`
                  : "Use no default"}
              </option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            {defaultDifficulty && !difficulty && (
              <p className="text-sm text-[var(--text-secondary)]">
                Lesson default: {defaultDifficulty}
              </p>
            )}
            {fieldErrors.difficulty && (
              <p className="text-sm text-red-700">{fieldErrors.difficulty}</p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={saving} disabled={isDisabled}>
            {saving ? "Saving..." : submitLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isDisabled}
          >
            {cancelLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
