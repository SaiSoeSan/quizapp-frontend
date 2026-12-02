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
  StudentLessonQuestion,
} from "@/types/lesson";
import type { StudentAttemptAnswer } from "@/types/lessonAttempt";

interface ResultQuestion {
  id: number;
  questionText: string;
  answer: StudentAttemptAnswer | null;
}

const encouragingMessage = (percentage: number) => {
  if (percentage >= 90) return "Excellent progress. Keep building on what you know.";
  if (percentage >= 70) return "Nice work. A little more practice will help it stick.";
  if (percentage >= 50) return "You are building understanding one question at a time.";
  return "Keep learning. Every attempt gives you another chance to improve.";
};

function ScoreRing({ percentage }: { percentage: number }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage / 100);

  return (
    <svg
      role="img"
      aria-label={`${percentage}% score`}
      viewBox="0 0 120 120"
      className="mx-auto h-36 w-36"
    >
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="var(--border)"
        strokeWidth="10"
      />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="var(--brand)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 60 60)"
      />
      <text
        x="60"
        y="66"
        textAnchor="middle"
        className="fill-[var(--text-primary)] text-2xl font-bold"
      >
        {percentage}%
      </text>
    </svg>
  );
}

export default function AttemptResultPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = Number(params.attemptId);
  const validAttemptId = Number.isSafeInteger(attemptId) && attemptId > 0;
  const [attempt, setAttempt] = useState<AttemptSummary | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [questions, setQuestions] = useState<ResultQuestion[]>([]);
  const [lessonWarning, setLessonWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingAgain, setStartingAgain] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const detail = await attemptService.getById(attemptId);
      if (detail.attempt.status !== "completed") {
        router.replace(`/student/attempts/${attemptId}`);
        return;
      }

      setAttempt(detail.attempt);
      const answerByQuestion = new Map(
        detail.answers.map((answer) => [answer.questionId, answer]),
      );
      let lessonQuestions: StudentLessonQuestion[] = [];
      try {
        const lesson = await lessonService.getPublishedById(
          detail.attempt.lessonId,
        );
        setLessonTitle(lesson.title);
        lessonQuestions = lesson.questions;
        setLessonWarning(null);
      } catch (lessonError) {
        const status = toApiError(lessonError).status;
        if (status === 401 || status === 403) throw lessonError;
        setLessonTitle(`Lesson ${detail.attempt.lessonId}`);
        if (status === 404) {
          setLessonWarning(
            "This lesson is no longer published. Showing the saved attempt answers.",
          );
        } else {
          setLessonWarning(
            "Lesson details could not be loaded. Showing the saved attempt answers.",
          );
        }
      }

      const resultQuestions: ResultQuestion[] = lessonQuestions.length
        ? lessonQuestions.map((question) => ({
            id: question.id,
            questionText: question.questionText,
            answer: answerByQuestion.get(question.id) ?? null,
          }))
        : detail.answers.map((answer) => ({
            id: answer.questionId,
            questionText: answer.question?.text || `Question ${answer.questionId}`,
            answer,
          }));
      setQuestions(
        resultQuestions.sort((left, right) => {
          const leftMissed = left.answer?.isCorrect === false ? 0 : 1;
          const rightMissed = right.answer?.isCorrect === false ? 0 : 1;
          return leftMissed - rightMissed || left.id - right.id;
        }),
      );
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
    void loadResult();
  }, [loadResult, reloadCount, validAttemptId]);

  const startAgain = async () => {
    if (!attempt) return;
    setError(null);
    setStartingAgain(true);
    try {
      const resumed = await lessonService.startOrResumeAttempt(attempt.lessonId);
      router.push(`/student/attempts/${resumed.attempt.id}`);
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setStartingAgain(false);
    }
  };

  if (!validAttemptId || notFound) {
    return (
      <PageContainer>
        <EmptyState
          title={notFound ? "Result not found" : "Invalid attempt"}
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
        <LoadingSpinner title="Loading your practice result..." />
      </PageContainer>
    );
  }

  if (error || !attempt) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-2xl space-y-4">
          <Alert>{error || "The result could not be loaded."}</Alert>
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

  const totalQuestions = attempt.totalQuestions;
  const percentage =
    totalQuestions > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((attempt.score / totalQuestions) * 100)),
        )
      : 0;
  const correctCount = questions.filter(
    (question) => question.answer?.isCorrect === true,
  ).length;
  const stillLearningCount = Math.max(0, totalQuestions - correctCount);

  return (
    <PageContainer>
      <div className="mx-auto max-w-4xl space-y-6">
        <Button as="link" href="/student/attempts" variant="outline" size="sm">
          Back to history
        </Button>

        <Card className="text-center">
          <ScoreRing percentage={percentage} />
          <h1 className="mt-3 text-2xl font-bold text-[var(--text-primary)]">
            {lessonTitle || "Practice result"}
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            {encouragingMessage(percentage)}
          </p>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {Number(attempt.score).toFixed(2)} points out of {totalQuestions}
          </p>
          {lessonWarning && (
            <p className="mt-3 text-sm text-[var(--text-secondary)]" role="status">
              {lessonWarning}
            </p>
          )}
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="text-center">
            <p className="text-3xl font-bold text-green-800">{correctCount}</p>
            <p className="mt-1 font-medium text-[var(--text-primary)]">Got it</p>
          </Card>
          <Card className="text-center">
            <p className="text-3xl font-bold text-amber-800">
              {stillLearningCount}
            </p>
            <p className="mt-1 font-medium text-[var(--text-primary)]">
              Still learning
            </p>
          </Card>
        </div>

        {error && <Alert>{error}</Alert>}

        <Card>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Question results
          </h2>
          {questions.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              No saved answers were found for this attempt.
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {questions.map(({ id, questionText, answer }, index) => {
                const status =
                  answer?.isCorrect === true
                    ? "Correct"
                    : answer?.isCorrect === false
                      ? "Needs review"
                      : answer
                        ? "Feedback unavailable"
                        : "Not answered";
                return (
                  <li
                    key={id}
                    className={`rounded-lg border border-[var(--border)] p-4 ${
                      answer?.isCorrect === false
                        ? "border-l-4 border-l-amber-500"
                        : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-medium text-[var(--text-primary)]">
                        {index + 1}. {questionText}
                      </p>
                      <span className="text-sm font-medium text-[var(--text-secondary)]">
                        {status}
                      </span>
                    </div>
                    {answer?.selectedOption && (
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">
                        Your answer: {answer.selectedOption.text}
                      </p>
                    )}
                    {answer?.freeTextAnswer && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                        Your answer: {answer.freeTextAnswer}
                      </p>
                    )}
                    {answer?.feedback && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                        {answer.feedback}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button
            as="link"
            href={`/student/attempts/${attempt.id}/review`}
            variant="danger"
          >
            Review mistakes
          </Button>
          <Button
            variant="outline"
            onClick={startAgain}
            loading={startingAgain}
          >
            Practice again
          </Button>
          <Button as="link" href="/student/lessons" variant="outline">
            Back to lessons
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
