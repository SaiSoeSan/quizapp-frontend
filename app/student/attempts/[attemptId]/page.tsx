"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { ApiError, messageForApiError, toApiError } from "@/lib/api";
import { attemptService } from "@/services/attemptService";
import { lessonService } from "@/services/lessonService";
import type { AttemptSummary, StudentLessonQuestion } from "@/types/lesson";
import type {
  AnswerEvaluationResult,
  AttemptAnswerResult,
  StudentAttemptAnswer,
} from "@/types/lessonAttempt";

const hintStorageKey = (attemptId: number) =>
  `quizapp:attempt:${attemptId}:hints`;

const readHintHistory = (
  attemptId: number,
): { hints: Record<number, string[]>; warning: string | null } => {
  try {
    const stored = window.localStorage.getItem(hintStorageKey(attemptId));
    if (!stored) return { hints: {}, warning: null };
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {
        hints: {},
        warning: "Saved hint history could not be loaded. The server still enforces the hint limit.",
      };
    }

    const hints: Record<number, string[]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const questionId = Number(key);
      if (
        Number.isSafeInteger(questionId) &&
        questionId > 0 &&
        Array.isArray(value) &&
        value.every((hint) => typeof hint === "string")
      ) {
        hints[questionId] = value.slice(0, 3);
      }
    }
    return { hints, warning: null };
  } catch {
    return {
      hints: {},
      warning: "Saved hint history could not be loaded. The server still enforces the hint limit.",
    };
  }
};

const isAnswered = (answer: StudentAttemptAnswer) =>
  Boolean(answer.answeredAt) ||
  answer.selectedOption !== null ||
  answer.freeTextAnswer !== null;

const isFreeTextResult = (
  result: AttemptAnswerResult,
): result is Extract<AttemptAnswerResult, { evaluationStatus: string }> =>
  "evaluationStatus" in result;

export default function AttemptRunnerPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = Number(params.attemptId);
  const validAttemptId = Number.isSafeInteger(attemptId) && attemptId > 0;
  const [lessonTitle, setLessonTitle] = useState("");
  const [questions, setQuestions] = useState<StudentLessonQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [submission, setSubmission] = useState<AttemptAnswerResult | null>(null);
  const [missingPoints, setMissingPoints] = useState<string[]>([]);
  const [hintsByQuestion, setHintsByQuestion] = useState<
    Record<number, string[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [requestingHint, setRequestingHint] = useState(false);
  const [retryingEvaluation, setRetryingEvaluation] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [completedAttempt, setCompletedAttempt] =
    useState<Pick<AttemptSummary, "score" | "totalQuestions"> | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [freeTextAnswer, setFreeTextAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [hintWarning, setHintWarning] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const loadAttempt = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setSubmission(null);
    setCompletedAttempt(null);
    try {
      const detail = await attemptService.getById(attemptId);
      const savedHints = readHintHistory(attemptId);
      setHintsByQuestion(savedHints.hints);
      setHintWarning(savedHints.warning);
      setAnsweredCount(detail.answers.filter(isAnswered).length);

      if (detail.attempt.status === "completed") {
        setCompletedAttempt(detail.attempt);
        setQuestions([]);
        router.replace(`/student/attempts/${attemptId}/result`);
        return;
      }

      const resumed = await lessonService.startOrResumeAttempt(
        detail.attempt.lessonId,
      );
      if (resumed.attempt.id !== attemptId) {
        throw new ApiError(
          409,
          "ATTEMPT_RESUME_CONFLICT",
          "This attempt could not be resumed. Return to the lesson and try again.",
        );
      }
      if (resumed.attempt.status === "completed") {
        setCompletedAttempt(resumed.attempt);
        setQuestions([]);
        router.replace(`/student/attempts/${attemptId}/result`);
        return;
      }

      const answeredIds = new Set(
        detail.answers.filter(isAnswered).map((answer) => answer.questionId),
      );
      Object.entries(resumed.existingAnswers).forEach(([questionId, optionId]) => {
        if (optionId !== null) answeredIds.add(Number(questionId));
      });
      setLessonTitle(resumed.lesson.title);
      setQuestions(resumed.questions);
      setAnsweredCount(answeredIds.size);
      const nextQuestionIndex = resumed.questions.findIndex(
        (question) => !answeredIds.has(question.id),
      );
      setCurrentIndex(
        nextQuestionIndex === -1 ? resumed.questions.length : nextQuestionIndex,
      );
      setSelectedOptionId(null);
      setFreeTextAnswer("");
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
    void loadAttempt();
  }, [loadAttempt, validAttemptId]);

  const currentQuestion = questions[currentIndex] ?? null;
  const currentHints = currentQuestion
    ? hintsByQuestion[currentQuestion.id] ?? []
    : [];
  const allQuestionsAnswered =
    questions.length > 0 && currentIndex >= questions.length;

  const saveHints = (nextHints: Record<number, string[]>) => {
    setHintsByQuestion(nextHints);
    try {
      window.localStorage.setItem(
        hintStorageKey(attemptId),
        JSON.stringify(nextHints),
      );
    } catch {
      setHintError(
        "The hint was received, but this browser could not save its history.",
      );
    }
  };

  const requestHint = async () => {
    if (!currentQuestion || currentHints.length >= 3) return;
    setHintError(null);
    setRequestingHint(true);
    try {
      const response = await attemptService.requestHint(
        attemptId,
        currentQuestion.id,
        currentHints.length + 1,
      );
      saveHints({
        ...hintsByQuestion,
        [currentQuestion.id]: [...currentHints, response.hint],
      });
    } catch (requestError) {
      if (toApiError(requestError).status === 429) {
        saveHints({
          ...hintsByQuestion,
          [currentQuestion.id]: [
            ...currentHints,
            ...Array.from({ length: 3 - currentHints.length }, () => ""),
          ],
        });
        setHintError("You have used all three hints for this question.");
      } else {
        setHintError(messageForApiError(requestError));
      }
    } finally {
      setRequestingHint(false);
    }
  };

  const submitAnswer = async () => {
    if (!currentQuestion) return;
    setError(null);
    setFeedbackError(null);
    setSubmitting(true);
    try {
      let result: AttemptAnswerResult;
      if (currentQuestion.questionType === "multiple_choice") {
        if (selectedOptionId === null) {
          setError("Choose an answer before continuing.");
          return;
        }
        result = await attemptService.submitAnswer(attemptId, {
          questionId: currentQuestion.id,
          selectedOptionId,
        });
      } else {
        result = await attemptService.submitAnswer(attemptId, {
          questionId: currentQuestion.id,
          freeTextAnswer: freeTextAnswer.trim(),
        });
      }
      setSubmission(result);
      setMissingPoints([]);
      setAnsweredCount(result.progress.answered);
    } catch (requestError) {
      if (toApiError(requestError).status === 409) {
        const conflictMessage = messageForApiError(requestError);
        await loadAttempt();
        setError(`${conflictMessage} Your progress has been refreshed.`);
      } else {
        setError(messageForApiError(requestError));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const retryEvaluation = async () => {
    if (!currentQuestion || !freeTextAnswer.trim()) return;
    setFeedbackError(null);
    setRetryingEvaluation(true);
    try {
      const result: AnswerEvaluationResult =
        await attemptService.retryEvaluation(
          attemptId,
          currentQuestion.id,
          freeTextAnswer.trim(),
        );
      setSubmission((previous) => {
        if (!previous || !isFreeTextResult(previous)) return previous;
        return {
          ...previous,
          isCorrect: result.isCorrect,
          score: result.score,
          feedback: result.feedback,
          explanation: result.feedback,
          evaluationStatus: "ai",
          explanationStatus: "ok",
        };
      });
      setMissingPoints(result.missingPoints);
    } catch (requestError) {
      setFeedbackError(messageForApiError(requestError));
    } finally {
      setRetryingEvaluation(false);
    }
  };

  const continueToNextQuestion = () => {
    setSubmission(null);
    setMissingPoints([]);
    setSelectedOptionId(null);
    setFreeTextAnswer("");
    setHintError(null);
    setFeedbackError(null);
    setCurrentIndex((index) => index + 1);
  };

  const completeAttempt = async () => {
    if (!allQuestionsAnswered) return;
    setError(null);
    setCompleting(true);
    try {
      const result = await attemptService.complete(attemptId);
      setCompletedAttempt({
        score: result.score,
        totalQuestions: result.totalQuestions,
      });
      router.push(`/student/attempts/${attemptId}/result`);
    } catch (requestError) {
      if (toApiError(requestError).status === 409) {
        const conflictMessage = messageForApiError(requestError);
        await loadAttempt();
        setError(`${conflictMessage} Your progress has been refreshed.`);
      } else {
        setError(messageForApiError(requestError));
      }
    } finally {
      setCompleting(false);
    }
  };

  if (!validAttemptId || notFound) {
    return (
      <PageContainer>
        <EmptyState
          title={notFound ? "Attempt not found" : "Invalid attempt"}
          description="This practice attempt may no longer be available."
          action={
            <Link
              href="/student/lessons"
              className="font-medium text-[var(--brand)] underline underline-offset-4"
            >
              Back to lessons
            </Link>
          }
        />
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading your practice..." />
      </PageContainer>
    );
  }

  if (completedAttempt) {
    return (
      <PageContainer>
        <Card className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
            Practice complete
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {lessonTitle || "Your attempt is complete"}
          </h1>
          <p className="mt-3 text-[var(--text-secondary)]">
            Score: {Number(completedAttempt.score).toFixed(2)} out of{" "}
            {completedAttempt.totalQuestions}
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Your answers are saved. Detailed results will be available from your
            attempt history.
          </p>
          <Link
            href="/student/lessons"
            className="mt-6 inline-flex rounded-lg bg-[var(--brand)] px-4 py-2.5 font-medium text-white hover:bg-[var(--brand-hover)]"
          >
            Back to lessons
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const progressPercent =
    questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;
  const canSubmit =
    currentQuestion?.questionType === "multiple_choice"
      ? selectedOptionId !== null
      : Boolean(freeTextAnswer.trim()) && freeTextAnswer.length <= 2000;

  return (
    <PageContainer>
      <div className="mx-auto max-w-3xl space-y-5">
        <Link
          href="/student/lessons"
          className="text-sm font-medium text-[var(--brand)] underline underline-offset-4"
        >
          Back to lessons
        </Link>

        <header className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                Practice
              </p>
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                {lessonTitle || "Your lesson"}
              </h1>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              {answeredCount} of {questions.length} answered
            </span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Attempt progress"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full rounded-full bg-[var(--brand)] transition-[width]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>

        {error && <Alert>{error}</Alert>}

        {!questions.length && (
          <EmptyState
            title="Questions are unavailable"
            description="Return to the lesson and try starting the practice again."
            action={
              <Link
                href="/student/lessons"
                className="font-medium text-[var(--brand)] underline underline-offset-4"
              >
                Back to lessons
              </Link>
            }
          />
        )}

        {currentQuestion && (
          <>
            <Card>
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                Question {currentIndex + 1} of {questions.length}
              </p>
              <h2 className="mt-3 text-2xl font-semibold leading-snug text-[var(--text-primary)]">
                {currentQuestion.questionText}
              </h2>

              {hintWarning && (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">
                  {hintWarning}
                </p>
              )}
              {currentHints.filter(Boolean).map((hint, index) => (
                <div
                  key={`${currentQuestion.id}-${index}`}
                  className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950"
                >
                  <p className="font-semibold">Hint {index + 1}</p>
                  <p className="mt-1 whitespace-pre-wrap">{hint}</p>
                </div>
              ))}

              {currentQuestion.questionType === "multiple_choice" ? (
                <fieldset className="mt-6 space-y-3">
                  <legend className="sr-only">Choose one answer</legend>
                  {currentQuestion.options.map((option) => (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors ${
                        selectedOptionId === option.id
                          ? "border-[var(--brand)] bg-blue-50"
                          : "border-[var(--border)] hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        value={option.id}
                        checked={selectedOptionId === option.id}
                        onChange={() => setSelectedOptionId(option.id)}
                        disabled={Boolean(submission) || submitting}
                        className="h-4 w-4 accent-[var(--brand)]"
                      />
                      <span className="text-[var(--text-primary)]">
                        {option.optionText}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <div className="mt-6">
                  <label
                    htmlFor="free-text-answer"
                    className="mb-2 block text-sm font-medium text-[var(--text-primary)]"
                  >
                    Your answer
                  </label>
                  <textarea
                    id="free-text-answer"
                    value={freeTextAnswer}
                    onChange={(event) => setFreeTextAnswer(event.target.value)}
                    maxLength={2000}
                    rows={6}
                    disabled={Boolean(submission) || submitting}
                    className="w-full rounded-lg border border-[var(--border)] bg-white p-3 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:bg-slate-50"
                    aria-describedby="answer-character-count"
                  />
                  <p
                    id="answer-character-count"
                    className="mt-1 text-right text-xs text-[var(--text-secondary)]"
                  >
                    {freeTextAnswer.length} / 2000
                  </p>
                </div>
              )}

              {!submission && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <Button
                    variant="outline"
                    onClick={requestHint}
                    loading={requestingHint}
                    disabled={requestingHint || currentHints.length >= 3}
                  >
                    {requestingHint
                      ? "Getting hint..."
                      : `Hint (${currentHints.length}/3)`}
                  </Button>
                  <Button
                    onClick={submitAnswer}
                    loading={submitting}
                    disabled={!canSubmit || requestingHint || submitting}
                  >
                    {submitting ? "Checking..." : "Check answer"}
                  </Button>
                </div>
              )}
              {requestingHint && (
                <p className="mt-2 text-sm text-[var(--text-secondary)]" aria-live="polite">
                  Generating a hint. This may take a few seconds.
                </p>
              )}
              {hintError && (
                <div className="mt-4">
                  <Alert>{hintError}</Alert>
                </div>
              )}
            </Card>

            {submission && (
              <Card className="border-t-4 border-t-[var(--brand)]" aria-live="polite">
                {isFreeTextResult(submission) ? (
                  <div>
                    {submission.evaluationStatus === "ai" ? (
                      <>
                        <p
                          className={`font-semibold ${
                            submission.isCorrect
                              ? "text-green-800"
                              : "text-amber-800"
                          }`}
                        >
                          <span aria-hidden="true">
                            {submission.isCorrect ? "✓ " : "× "}
                          </span>
                          {submission.isCorrect
                            ? "Nice work!"
                            : "Not quite. Here's what to improve:"}
                        </p>
                        <p className="mt-2 text-sm text-[var(--text-primary)]">
                          Score: {submission.score ?? 0} / 100
                        </p>
                        {submission.feedback && (
                          <p className="mt-2 whitespace-pre-wrap text-[var(--text-secondary)]">
                            {submission.feedback}
                          </p>
                        )}
                        {missingPoints.length > 0 && (
                          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                            {missingPoints.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-[var(--text-primary)]">
                          Your answer is saved. AI feedback is unavailable right now.
                        </p>
                        <p className="mt-2 text-sm text-[var(--text-secondary)]">
                          You can continue or try to get feedback again.
                        </p>
                        {feedbackError && (
                          <div className="mt-3">
                            <Alert>{feedbackError}</Alert>
                          </div>
                        )}
                        <Button
                          variant="outline"
                          className="mt-4"
                          onClick={retryEvaluation}
                          loading={retryingEvaluation}
                        >
                          {retryingEvaluation ? "Trying again..." : "Try feedback again"}
                        </Button>
                      </>
                    )}
                  </div>
                ) : (
                  <div>
                    <p
                      className={`font-semibold ${
                        submission.isCorrect
                          ? "text-green-800"
                          : "text-amber-800"
                      }`}
                    >
                      <span aria-hidden="true">
                        {submission.isCorrect ? "✓ " : "× "}
                      </span>
                      {submission.isCorrect
                        ? "Correct"
                        : "Not quite. Here's the correct answer:"}
                    </p>
                    <p className="mt-2 text-sm text-[var(--text-primary)]">
                      {questions[currentIndex]?.options.find(
                        (option) => option.id === submission.correctOptionId,
                      )?.optionText ?? "The correct option is unavailable."}
                    </p>
                    {submission.explanation && (
                      <p className="mt-2 whitespace-pre-wrap text-[var(--text-secondary)]">
                        {submission.explanation}
                      </p>
                    )}
                    {submission.explanationStatus === "unavailable" && (
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">
                        Your answer was saved, but an explanation is unavailable right now.
                      </p>
                    )}
                  </div>
                )}
                <Button className="mt-5" onClick={continueToNextQuestion}>
                  Continue
                </Button>
              </Card>
            )}
          </>
        )}

        {allQuestionsAnswered && (
          <Card className="text-center">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              All questions answered
            </h2>
            <p className="mt-2 text-[var(--text-secondary)]">
              Finish this attempt to save your result.
            </p>
            <Button
              className="mt-5"
              onClick={completeAttempt}
              loading={completing}
              disabled={completing || answeredCount < questions.length}
            >
              {completing ? "Finishing..." : "Complete attempt"}
            </Button>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
