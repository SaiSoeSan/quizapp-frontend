"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError, toApiError } from "@/lib/api";
import { attemptService } from "@/services/attemptService";
import { lessonService } from "@/services/lessonService";
import type {
  AttemptSummary,
  LessonQuestionOption,
  LessonQuestionType,
  StudentLessonQuestion,
} from "@/types/lesson";
import type {
  AttemptExplanationResult,
  StudentAttemptAnswer,
} from "@/types/lessonAttempt";

interface ReviewQuestion {
  id: number;
  questionText: string;
  questionType: LessonQuestionType;
  options: LessonQuestionOption[];
  answer: StudentAttemptAnswer | null;
}

export default function AttemptReviewPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = Number(params.attemptId);
  const validAttemptId = Number.isSafeInteger(attemptId) && attemptId > 0;
  const [attempt, setAttempt] = useState<AttemptSummary | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [questions, setQuestions] = useState<ReviewQuestion[]>([]);
  const [explanations, setExplanations] = useState<
    Record<number, AttemptExplanationResult>
  >({});
  const [loadingExplanationId, setLoadingExplanationId] = useState<number | null>(
    null,
  );
  const [explanationErrors, setExplanationErrors] = useState<
    Record<number, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const loadReview = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const detail = await attemptService.getById(attemptId);
      setAttempt(detail.attempt);
      if (detail.attempt.status !== "completed") {
        router.replace(`/student/attempts/${attemptId}`);
        return;
      }

      const answersByQuestion = new Map(
        detail.answers.map((answer) => [answer.questionId, answer]),
      );
      let lessonQuestions: StudentLessonQuestion[] = [];
      try {
        const lesson = await lessonService.getPublishedById(
          detail.attempt.lessonId,
        );
        setLessonTitle(lesson.title);
        lessonQuestions = lesson.questions;
      } catch (lessonError) {
        const status = toApiError(lessonError).status;
        if (status === 401 || status === 403) throw lessonError;
        setLessonTitle(`Lesson ${detail.attempt.lessonId}`);
      }

      const reviewQuestions: ReviewQuestion[] = lessonQuestions.length
        ? lessonQuestions.map((question) => ({
            ...question,
            options: question.options,
            answer: answersByQuestion.get(question.id) ?? null,
          }))
        : detail.answers.map((answer) => ({
            id: answer.questionId,
            questionText: answer.question?.text || `Question ${answer.questionId}`,
            questionType:
              answer.freeTextAnswer !== null ? "free_text" : "multiple_choice",
            options: [],
            answer,
          }));

      setQuestions(
        reviewQuestions.sort((left, right) => {
          const leftMissed = left.answer?.isCorrect === false ? 0 : 1;
          const rightMissed = right.answer?.isCorrect === false ? 0 : 1;
          return leftMissed - rightMissed || left.id - right.id;
        }),
      );
      setExplanations({});
      setExplanationErrors({});
    } catch (requestError) {
      if (toApiError(requestError).status === 404) setNotFound(true);
      else setError(messageForApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [attemptId, router]);

  useEffect(() => {
    if (!validAttemptId) {
      setLoading(false);
      return;
    }
    void loadReview();
  }, [loadReview, reloadCount, validAttemptId]);

  const explainAnswer = async (questionId: number) => {
    setLoadingExplanationId(questionId);
    setExplanationErrors((current) => ({ ...current, [questionId]: "" }));
    try {
      const explanation = await attemptService.explainAnswer(
        attemptId,
        questionId,
      );
      setExplanations((current) => ({
        ...current,
        [questionId]: explanation,
      }));
    } catch (requestError) {
      setExplanationErrors((current) => ({
        ...current,
        [questionId]: messageForApiError(requestError),
      }));
    } finally {
      setLoadingExplanationId(null);
    }
  };

  if (!validAttemptId || notFound) {
    return (
      <PageContainer>
        <EmptyState
          title={notFound ? "Attempt not found" : "Invalid attempt"}
          description="This attempt may no longer be available."
          action={
            <Button as="link" href="/student/attempts" variant="outline">
              Back to history
            </Button>
          }
        />
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading your answer review..." />
      </PageContainer>
    );
  }

  if (error || !attempt) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{error || "Your answer review could not be loaded."}</Alert>
          <Button
            variant="outline"
            onClick={() => {
              setLoading(true);
              setReloadCount((count) => count + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
              Answer review
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
              {lessonTitle || `Attempt ${attempt.id}`}
            </h1>
          </div>
          <Button
            as="link"
            href={`/student/attempts/${attempt.id}/result`}
            variant="outline"
            size="sm"
          >
            Back to result
          </Button>
        </div>

        {questions.length === 0 ? (
          <EmptyState
            title="No answer details available"
            description="There are no recorded answers to review for this attempt."
          />
        ) : (
          questions.map((question, index) => {
            const answer = question.answer;
            const generated = explanations[question.id];
            const selectedOption = answer?.selectedOption;
            const correctOptionId =
              generated?.correctOptionId ??
              (answer?.isCorrect === true ? selectedOption?.id ?? null : null);
            const correctOption = question.options.find(
              (option) => option.id === correctOptionId,
            );
            const explanationText =
              generated?.explanation || answer?.explanation || answer?.feedback;
            const needsCorrectAnswer = Boolean(
              answer?.isCorrect === false &&
                question.questionType === "multiple_choice" &&
                !generated,
            );
            const needsExplanation = Boolean(
              answer && !explanationText,
            );
            const canRequestExplanation =
              answer !== null && (needsCorrectAnswer || needsExplanation);
            const answerStatus = !answer
              ? "Not answered"
              : answer.isCorrect === true
                ? "Correct"
                : answer.isCorrect === false
                  ? "Needs review"
                  : "Feedback unavailable";

            return (
              <Card
                key={question.id}
                className={
                  answer?.isCorrect === false
                    ? "border-l-4 border-l-amber-500"
                    : ""
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="font-semibold text-[var(--text-primary)]">
                    {index + 1}. {question.questionText}
                  </h2>
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    {answerStatus}
                  </span>
                </div>

                {selectedOption && (
                  <p className="mt-4 text-sm text-[var(--text-secondary)]">
                    Your answer: {selectedOption.text}
                  </p>
                )}
                {answer?.freeTextAnswer && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Your answer
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                      {answer.freeTextAnswer}
                    </p>
                  </div>
                )}

                {question.questionType === "multiple_choice" &&
                  answer?.isCorrect === true &&
                  selectedOption && (
                    <p className="mt-3 text-sm text-green-800">
                      Correct answer: {selectedOption.text}
                    </p>
                  )}
                {question.questionType === "multiple_choice" &&
                  answer?.isCorrect === false && (
                    <p className="mt-3 text-sm text-[var(--text-secondary)]">
                      {correctOption
                        ? `Correct answer: ${correctOption.optionText}`
                        : generated?.correctOptionId
                          ? "The answer explanation loaded, but the correct option text is unavailable for this lesson."
                          : "Request an explanation to load the correct answer."}
                    </p>
                  )}

                {explanationText && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Explanation and feedback
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                      {explanationText}
                    </p>
                  </div>
                )}
                {question.questionType === "free_text" &&
                  answer?.score !== null &&
                  answer?.score !== undefined && (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">
                    Free-text score: {answer.score} / 100
                  </p>
                )}
                {answer && !explanationText && (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">
                    Feedback is not available for this answer yet.
                  </p>
                )}

                {explanationErrors[question.id] && (
                  <div className="mt-3">
                    <Alert>{explanationErrors[question.id]}</Alert>
                  </div>
                )}
                {canRequestExplanation && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => explainAnswer(question.id)}
                    loading={loadingExplanationId === question.id}
                    disabled={loadingExplanationId !== null}
                  >
                    {loadingExplanationId === question.id
                      ? "Getting explanation..."
                      : needsCorrectAnswer
                        ? "Show correct answer and explanation"
                        : "Explain this answer"}
                  </Button>
                )}
              </Card>
            );
          })
        )}
      </div>
    </PageContainer>
  );
}
