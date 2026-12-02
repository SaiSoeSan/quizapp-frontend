"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type { LessonSummary } from "@/types/lesson";

function LessonCard({ lesson }: { lesson: LessonSummary }) {
  const letter = lesson.title.trim().charAt(0).toUpperCase() || "L";
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-[var(--brand-soft)] via-violet-50 to-indigo-100">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/80 text-2xl font-bold text-[var(--brand)] shadow-sm">
          {letter}
        </span>
        <span className="absolute right-4 top-4 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold capitalize text-[var(--text-secondary)]">
          {lesson.defaultDifficulty ?? "All levels"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {lesson.topic && (
          <span className="w-fit rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand)]">
            {lesson.topic}
          </span>
        )}
        <h2 className="mt-3 text-lg font-bold leading-snug text-[var(--text-primary)]">
          {lesson.title}
        </h2>
        <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-secondary)]">
          {lesson.description || "Explore the lesson material and practice what you learn."}
        </p>
        <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Lesson · Practice
          </span>
          <Link
            href={`/student/lessons/${lesson.id}`}
            className="inline-flex min-h-10 items-center rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
          >
            View lesson
          </Link>
        </div>
      </div>
    </article>
  );
}

function StudentLessonsContent() {
  const searchParams = useSearchParams();
  const requestedSearch = searchParams.get("search") ?? "";
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [search, setSearch] = useState(requestedSearch);
  const [selectedTopic, setSelectedTopic] = useState("All topics");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => setSearch(requestedSearch), [requestedSearch]);

  useEffect(() => {
    let active = true;
    const loadLessons = async () => {
      try {
        const publishedLessons = await lessonService.listPublished();
        if (active) setLessons(publishedLessons);
      } catch (requestError) {
        if (active) setError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLessons();
    return () => {
      active = false;
    };
  }, [reloadCount]);

  const topics = useMemo(
    () =>
      Array.from(
        new Set(
          lessons
            .map((lesson) => lesson.topic?.trim())
            .filter((topic): topic is string => Boolean(topic)),
        ),
      ),
    [lessons],
  );
  const filteredLessons = useMemo(() => {
    const term = search.trim().toLowerCase();
    return lessons.filter((lesson) => {
      const searchableText = [
        lesson.title,
        lesson.topic ?? "",
        lesson.description ?? "",
      ]
        .join(" ")
        .toLowerCase();
      const matchesSearch = !term || searchableText.includes(term);
      const matchesTopic =
        selectedTopic === "All topics" || lesson.topic === selectedTopic;
      return matchesSearch && matchesTopic;
    });
  }, [lessons, search, selectedTopic]);

  const retry = () => {
    setError(null);
    setLoading(true);
    setReloadCount((count) => count + 1);
  };

  return (
    <PageContainer>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--brand)]">
            Your learning library
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Explore lessons
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            Learn the material, then practice with helpful feedback.
          </p>
        </div>
        <span className="rounded-full border border-[var(--border)] bg-white px-3 py-1.5 text-sm text-[var(--text-secondary)]">
          {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"} available
        </span>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative block flex-1">
          <span className="sr-only">Search lessons and topics</span>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="m20 20-4-4" />
          </svg>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search lessons and topics"
            className="h-12 w-full rounded-xl border border-[var(--border)] bg-white pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--brand)]"
          />
        </label>
        <label className="sr-only" htmlFor="lesson-topic-filter">
          Filter lessons by topic
        </label>
        <select
          id="lesson-topic-filter"
          value={selectedTopic}
          onChange={(event) => setSelectedTopic(event.target.value)}
          className="h-12 rounded-xl border border-[var(--border)] bg-white px-4 text-sm text-[var(--text-primary)] focus-visible:border-[var(--brand)] sm:min-w-48"
        >
          <option>All topics</option>
          {topics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </div>

      {loading && <LoadingSpinner title="Loading lessons..." />}

      {!loading && error && (
        <div className="space-y-4">
          <Alert>{error}</Alert>
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && lessons.length === 0 && (
        <EmptyState
          title="No published lessons yet"
          description="Check back later. New lessons will appear here after they are published."
        />
      )}

      {!loading && !error && lessons.length > 0 && filteredLessons.length === 0 && (
        <EmptyState
          title="No lessons match your search"
          description="Try a different title, topic, or filter."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setSelectedTopic("All topics");
              }}
            >
              Clear filters
            </Button>
          }
        />
      )}

      {!loading && !error && filteredLessons.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLessons.map((lesson) => (
            <LessonCard key={lesson.id} lesson={lesson} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

export default function StudentLessonsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <LoadingSpinner title="Loading lessons..." />
        </PageContainer>
      }
    >
      <StudentLessonsContent />
    </Suspense>
  );
}
