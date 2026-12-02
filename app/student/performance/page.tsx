"use client";

import { useEffect, useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { aiLearningService } from "@/services/aiLearningService";
import type {
  InsufficientPerformanceAnalysis,
  PerformanceAnalysisResponse,
  TopicPerformance,
} from "@/types/aiLearning";

const isInsufficient = (
  analysis: PerformanceAnalysisResponse,
): analysis is InsufficientPerformanceAnalysis =>
  "status" in analysis && analysis.status === "insufficient_data";

const accuracyPercent = (accuracy: number) =>
  Math.min(100, Math.max(0, Math.round(accuracy * 100)));

function TopicBar({
  topic,
  tone,
}: {
  topic: TopicPerformance;
  tone: "weak" | "strong";
}) {
  const percentage = accuracyPercent(topic.accuracy);
  const barColor =
    tone === "weak" ? "bg-amber-600" : "bg-green-700";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium text-[var(--text-primary)]">{topic.topic}</h3>
        <span className="text-sm text-[var(--text-secondary)]">
          {percentage}% accuracy · {topic.questionsAnswered} answers
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-slate-200"
        role="meter"
        aria-label={`${topic.topic} accuracy`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function StudentPerformancePage() {
  const [analysis, setAnalysis] = useState<PerformanceAnalysisResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadAnalysis = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await aiLearningService.getPerformanceAnalysis();
        if (active) setAnalysis(result);
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAnalysis();
    return () => {
      active = false;
    };
  }, [reloadCount]);

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Preparing your performance analysis..." />
      </PageContainer>
    );
  }

  if (error || !analysis) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{error || "Your performance analysis could not be loaded."}</Alert>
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

  if (isInsufficient(analysis)) {
    const progress = Math.min(
      100,
      Math.round((analysis.answered / analysis.minimumAnswers) * 100),
    );
    return (
      <PageContainer>
        <header className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
            Student workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
            Your performance
          </h1>
        </header>
        <Card className="mx-auto max-w-2xl">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Answer at least {analysis.minimumAnswers} questions to unlock your
            analysis
          </h2>
          <p className="mt-2 text-[var(--text-secondary)]">
            You have answered {analysis.answered} of {analysis.minimumAnswers}{" "}
            questions so far.
          </p>
          <div
            className="mt-5 h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Answers needed for performance analysis"
            aria-valuemin={0}
            aria-valuemax={analysis.minimumAnswers}
            aria-valuenow={analysis.answered}
          >
            <div
              className="h-full rounded-full bg-[var(--brand)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <Button as="link" href="/student/lessons" className="mt-5">
            Browse lessons
          </Button>
        </Card>
      </PageContainer>
    );
  }

  const hasWeakTopics = analysis.weakTopics.length > 0;

  return (
    <PageContainer>
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Student workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
          Your performance
        </h1>
        <p className="mt-2 max-w-3xl text-[var(--text-secondary)]">
          {analysis.summary}
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Topics to practice
          </h2>
          {!hasWeakTopics ? (
            <EmptyState
              title="No weak topics identified"
              description="Keep practicing. New topic insights will appear as you answer more questions."
            />
          ) : (
            <div className="mt-5 space-y-5">
              {analysis.weakTopics.map((topic) => (
                <div key={topic.topic} className="space-y-3">
                  <TopicBar topic={topic} tone="weak" />
                  <Button
                    as="link"
                    href={`/student/practice?topic=${encodeURIComponent(topic.topic)}`}
                    variant="outline"
                    size="sm"
                  >
                    Practice this topic
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Topics going well
          </h2>
          {analysis.strongTopics.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              Keep answering questions to discover your strongest topics.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {analysis.strongTopics.map((topic) => (
                <TopicBar key={topic.topic} topic={topic} tone="strong" />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-5">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Recommendations
        </h2>
        {analysis.recommendations.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            No recommendations right now. Keep practicing at your own pace.
          </p>
        ) : (
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[var(--text-secondary)]">
            {analysis.recommendations.map((recommendation) => (
              <li key={recommendation}>{recommendation}</li>
            ))}
          </ul>
        )}
      </Card>
    </PageContainer>
  );
}
