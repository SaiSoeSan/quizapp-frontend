"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { messageForApiError } from "@/lib/api";
import { adminAuthoringService } from "@/services/adminAuthoringService";
import { lessonService } from "@/services/lessonService";
import type {
  AdminAuthoringQuestion,
  RegenerationReason,
  RegenerateQuestionResponse,
} from "@/types/adminAuthoring";
import type {
  AdminLessonQuestion,
  AdminQuestionUpdateInput,
} from "@/types/lesson";

interface QuestionRegenerationPanelProps {
  lessonId: number;
  question: AdminLessonQuestion;
  autoOpen?: boolean;
  onUpdated: () => void;
}

const reasons: { value: RegenerationReason; label: string }[] = [
  { value: "unclear", label: "Unclear" },
  { value: "too_easy", label: "Too easy" },
  { value: "too_hard", label: "Too hard" },
  { value: "incorrect", label: "Incorrect" },
  { value: "other", label: "Other" },
];

const QuestionPreview = ({
  question,
  currentQuestionType,
}: {
  question: AdminAuthoringQuestion | AdminLessonQuestion;
  currentQuestionType: AdminLessonQuestion["questionType"];
}) => {
  const questionText =
    "questionText" in question ? question.questionText : question.question;
  const options = question.options ?? [];
  const correctAnswer =
    "correctAnswer" in question ? question.correctAnswer : undefined;

  return (
    <div>
      <h4 className="font-semibold text-[var(--text-primary)]">
        {questionText}
      </h4>
      {currentQuestionType === "multiple_choice" ? (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
          {options.map((option, index) => {
            const optionText =
              typeof option === "string" ? option : option.optionText;
            const isCorrect =
              typeof option === "string"
                ? optionText === correctAnswer
                : option.isCorrect;
            return (
              <li key={`${index}-${optionText}`}>
                {optionText}
                {isCorrect && (
                  <span className="ml-2 font-semibold text-green-800">
                    Correct answer
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
          <span className="font-medium">Reference answer:</span>{" "}
          {"referenceAnswer" in question ? question.referenceAnswer : ""}
        </p>
      )}
      {question.explanation && (
        <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
          <span className="font-medium">Explanation:</span>{" "}
          {question.explanation}
        </p>
      )}
    </div>
  );
};

export default function QuestionRegenerationPanel({
  lessonId,
  question,
  autoOpen = false,
  onUpdated,
}: QuestionRegenerationPanelProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<RegenerationReason>("unclear");
  const [feedback, setFeedback] = useState("");
  const [candidate, setCandidate] =
    useState<RegenerateQuestionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (autoOpen) setOpen(true);
  }, [autoOpen]);

  const generateCandidate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const result = await adminAuthoringService.regenerateQuestion(
        question.id,
        reason,
        feedback.trim() || undefined,
      );
      setCandidate(result);
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  const applyCandidate = async () => {
    if (!candidate) return;
    setError(null);
    setSuccess(null);
    setApplying(true);

    const updateData: AdminQuestionUpdateInput = {
      questionText: candidate.question.question,
      questionType: question.questionType,
      explanation: candidate.question.explanation || null,
      referenceAnswer:
        question.questionType === "free_text"
          ? candidate.question.referenceAnswer ?? null
          : null,
      difficulty: candidate.difficulty,
    };

    if (question.questionType === "multiple_choice") {
      updateData.options = (candidate.question.options ?? []).map(
        (optionText) => ({
          optionText,
          isCorrect: optionText === candidate.question.correctAnswer,
        }),
      );
    }

    try {
      await lessonService.updateAdminQuestion(
        lessonId,
        question.id,
        updateData,
      );
      setCandidate(null);
      setOpen(false);
      setSuccess("Question updated from the AI candidate.");
      onUpdated();
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setApplying(false);
    }
  };

  const discardCandidate = () => {
    setCandidate(null);
    setError(null);
    setSuccess(null);
    setOpen(false);
  };

  return (
    <div className="mt-4">
      {success && <Alert variant="success">{success}</Alert>}
      {!open ? (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setOpen(true);
            setError(null);
            setSuccess(null);
          }}
        >
          Regenerate with AI
        </Button>
      ) : (
        <Card>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Regenerate question
            </h3>
            {error && <Alert>{error}</Alert>}
            <form
              onSubmit={(event) => void generateCandidate(event)}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor={`${id}-reason`}
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Reason
                </label>
                <select
                  id={`${id}-reason`}
                  value={reason}
                  onChange={(event) => {
                    const selected = reasons.find(
                      (item) => item.value === event.target.value,
                    );
                    if (selected) setReason(selected.value);
                  }}
                  disabled={loading || applying}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] disabled:opacity-60"
                >
                  {reasons.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor={`${id}-feedback`}
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Optional feedback (up to 300 characters)
                </label>
                <textarea
                  id={`${id}-feedback`}
                  rows={2}
                  maxLength={300}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  disabled={loading || applying}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] disabled:opacity-60"
                />
              </div>
              <div className="flex flex-wrap gap-3 sm:col-span-2">
                <Button type="submit" loading={loading} disabled={applying}>
                  Generate candidate
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    discardCandidate();
                  }}
                  disabled={loading || applying}
                >
                  Close
                </Button>
              </div>
            </form>

            {candidate && (
              <div className="grid gap-4 border-t border-[var(--border)] pt-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-semibold">Current question</p>
                  <QuestionPreview
                    question={question}
                    currentQuestionType={question.questionType}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">
                    AI candidate · {candidate.difficulty}
                  </p>
                  <QuestionPreview
                    question={candidate.question}
                    currentQuestionType={question.questionType}
                  />
                </div>
                <div className="flex flex-wrap gap-3 md:col-span-2">
                  <Button
                    onClick={() => void applyCandidate()}
                    loading={applying}
                    disabled={loading}
                  >
                    Use this
                  </Button>
                  <Button
                    variant="outline"
                    onClick={discardCandidate}
                    disabled={loading || applying}
                  >
                    Discard candidate
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
