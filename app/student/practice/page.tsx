"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import FormField from "@/components/ui/FormField";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { aiLearningService } from "@/services/aiLearningService";
import type {
  InsufficientPerformanceAnalysis,
  PerformanceAnalysisResponse,
  PracticeQuiz,
} from "@/types/aiLearning";

const isInsufficient = (
  analysis: PerformanceAnalysisResponse,
): analysis is InsufficientPerformanceAnalysis =>
  "status" in analysis && analysis.status === "insufficient_data";

const isRecord = (value: unknown): value is Record<string, unknown> =>
typeof value === "object" && value !== null;

const isValidPracticeQuiz = (
value: unknown,
  expectedCount: number,
  expectedTopic: string,
): value is PracticeQuiz => {
if (
  !isRecord(value) ||
  typeof value.topic !== "string" ||
  value.topic.toLowerCase() !== expectedTopic.toLowerCase() ||
  !["beginner", "intermediate", "advanced"].includes(
    String(value.difficulty),
  ) ||
  !Array.isArray(value.questions) ||
  value.questions.length !== expectedCount
) {
  return false;
}

return value.questions.every((question) => {
  if (
    !isRecord(question) ||
    typeof question.question !== "string" ||
    question.question.trim().length === 0 ||
    !Array.isArray(question.options) ||
    question.options.length !== 4 ||
    !question.options.every(
      (option) => typeof option === "string" && option.trim().length > 0,
    ) ||
    typeof question.correctAnswer !== "string" ||
    !question.options.includes(question.correctAnswer) ||
    typeof question.explanation !== "string" ||
    question.explanation.trim().length === 0
  ) {
    return false;
  }
  return true;
});
};

function PracticeQuizContent() {
  const searchParams = useSearchParams();
  const requestedTopic = searchParams.get("topic") || "";
  const [analysis, setAnalysis] = useState<PerformanceAnalysisResponse | null>(
    null,
  );
  const [topic, setTopic] = useState("");
  const [questionCount, setQuestionCount] = useState("5");
  const [quiz, setQuiz] = useState<PracticeQuiz | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadAnalysis = async () => {
      try {
        const result = await aiLearningService.getPerformanceAnalysis();
        if (!active) return;
        setAnalysis(result);
        if (!isInsufficient(result)) {
          const selected =
            result.weakTopics.find(
              (item) => item.topic === requestedTopic,
            ) ?? result.weakTopics[0];
          setTopic(selected?.topic ?? "");
        }
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoadingAnalysis(false);
      }
    };

    void loadAnalysis();
    return () => {
      active = false;
    };
  }, [requestedTopic]);

  const generateQuiz = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const count = Number(questionCount);
    if (!topic || !Number.isInteger(count) || count < 1 || count > 10) {
      setError("Choose a weak topic and a question count from 1 to 10.");
      return;
    }

    setError(null);
    setGenerating(true);
    try {
      const generatedQuiz = await aiLearningService.generatePracticeQuiz(
        topic,
        count,
      );
      if (!isValidPracticeQuiz(generatedQuiz, count, topic)) {
        setError("The generated quiz could not be displayed. Please try again.");
        return;
      }
      setQuiz(generatedQuiz);
      setQuestionIndex(0);
      setSelectedAnswer(null);
      setChecked(false);
      setCorrectCount(0);
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setGenerating(false);
    }
  };

  const checkAnswer = () => {
    if (!quiz || !selectedAnswer || checked) return;
    setChecked(true);
    if (selectedAnswer === quiz.questions[questionIndex].correctAnswer) {
      setCorrectCount((count) => count + 1);
    }
  };

  const continueQuiz = () => {
    if (!quiz) return;
    if (questionIndex === quiz.questions.length - 1) {
      setQuestionIndex(quiz.questions.length);
      return;
    }
    setQuestionIndex((index) => index + 1);
    setSelectedAnswer(null);
    setChecked(false);
  };

  const startAnotherQuiz = () => {
    setQuiz(null);
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setChecked(false);
    setCorrectCount(0);
    setError(null);
  };

  if (loadingAnalysis) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading your weak topics..." />
      </PageContainer>
    );
  }

  if (error && !analysis) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{error}</Alert>
          <Button as="link" href="/student/performance" variant="outline">
            Back to performance
          </Button>
        </div>
      </PageContainer>
    );
  }

  if (!analysis) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>Your performance analysis is unavailable.</Alert>
          <Button as="link" href="/student/performance" variant="outline">
            Back to performance
          </Button>
        </div>
      </PageContainer>
    );
  }

  if (isInsufficient(analysis)) {
    return (
      <PageContainer>
        <EmptyState
          title="More answers needed"
          description={`Answer at least ${analysis.minimumAnswers} questions to unlock weak-topic practice. You have answered ${analysis.answered} so far.`}
          action={
            <Button as="link" href="/student/lessons" variant="outline">
              Browse lessons
            </Button>
          }
        />
      </PageContainer>
    );
  }

  if (analysis.weakTopics.length === 0) {
    return (
      <PageContainer>
        <EmptyState
          title="No weak topics to practice"
          description="Your analysis has not identified a topic for a practice quiz yet."
          action={
            <Button as="link" href="/student/performance" variant="outline">
              Back to performance
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const currentQuestion = quiz?.questions[questionIndex] ?? null;
  const isComplete = Boolean(quiz && questionIndex >= quiz.questions.length);

  return (
    <PageContainer>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
              AI quiz practice
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Generate a focused practice quiz
            </h1>
          </div>
          <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-sm font-medium text-[var(--brand)]">
            Practice only. These answers are not saved to your history.
          </span>
        </div>

        {error && <Alert>{error}</Alert>}

        {!quiz && (
          <Card>
            <p className="mb-5 text-sm text-[var(--text-secondary)]">
              Choose a topic identified by your performance analysis. This
              first version creates temporary quizzes from your weak topics;
              generated answers do not change your lesson history.
            </p>
            <form onSubmit={generateQuiz} className="space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="practice-topic"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Weak topic
                </label>
                <select
                  id="practice-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  disabled={generating}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
                >
                  {analysis.weakTopics.map((item) => (
                    <option key={item.topic} value={item.topic}>
                      {item.topic} ({Math.round(item.accuracy * 100)}% accuracy)
                    </option>
                  ))}
                </select>
              </div>
              <FormField
                label="Number of questions"
                type="number"
                min={1}
                max={10}
                value={questionCount}
                onChange={(event) => setQuestionCount(event.target.value)}
                disabled={generating}
                hint="Choose between 1 and 10 questions."
              />
              <Button type="submit" loading={generating} disabled={generating}>
                {generating ? "Creating practice quiz..." : "Create practice quiz"}
              </Button>
              {generating && (
                <p className="text-sm text-[var(--text-secondary)]" aria-live="polite">
                  Generating questions. This may take a few seconds.
                </p>
              )}
            </form>
          </Card>
        )}

        {quiz && isComplete && (
          <Card className="text-center">
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">
              Practice complete
            </h2>
            <p className="mt-3 text-lg text-[var(--text-secondary)]">
              You got {correctCount} of {quiz.questions.length} questions right.
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              This practice quiz was not saved to your history.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={startAnotherQuiz}>
                Try another quiz
              </Button>
              <Button as="link" href="/student/performance" variant="danger">
                Back to performance
              </Button>
            </div>
          </Card>
        )}

        {quiz && currentQuestion && (
          <>
            <Card>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  {quiz.topic} · {quiz.difficulty}
                </p>
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  Question {questionIndex + 1} of {quiz.questions.length}
                </p>
              </div>
              <h2 className="mt-4 text-2xl font-semibold leading-snug text-[var(--text-primary)]">
                {currentQuestion.question}
              </h2>
              <fieldset className="mt-6 space-y-3">
                <legend className="sr-only">Choose one answer</legend>
                {currentQuestion.options.map((option) => (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${
                      selectedAnswer === option
                        ? "border-[var(--brand)] bg-blue-50"
                        : "border-[var(--border)] hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`practice-question-${questionIndex}`}
                      value={option}
                      checked={selectedAnswer === option}
                      onChange={() => setSelectedAnswer(option)}
                      disabled={checked}
                      className="h-4 w-4 accent-[var(--brand)]"
                    />
                    <span className="text-[var(--text-primary)]">{option}</span>
                  </label>
                ))}
              </fieldset>
              {checked && (
                <div
                  className="mt-5 rounded-lg border border-[var(--border)] bg-slate-50 p-4"
                  aria-live="polite"
                >
                  <p
                    className={`font-semibold ${
                      selectedAnswer === currentQuestion.correctAnswer
                        ? "text-green-800"
                        : "text-amber-800"
                    }`}
                  >
                    {selectedAnswer === currentQuestion.correctAnswer
                      ? "Nice work!"
                      : `Not quite. The correct answer is ${currentQuestion.correctAnswer}.`}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
              <div className="mt-6 flex justify-end">
                {!checked ? (
                  <Button
                    onClick={checkAnswer}
                    disabled={!selectedAnswer}
                  >
                    Check answer
                  </Button>
                ) : (
                  <Button onClick={continueQuiz}>Continue</Button>
                )}
              </div>
            </Card>
            <p className="text-center text-sm text-[var(--text-secondary)]">
              Practice only. These answers are not saved to your history.
            </p>
          </>
        )}
      </div>
    </PageContainer>
  );
}

export default function StudentPracticeQuizPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <LoadingSpinner title="Loading practice quiz..." />
        </PageContainer>
      }
    >
      <PracticeQuizContent />
    </Suspense>
  );
}
