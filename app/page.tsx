"use client";

import Link from "next/link";
import { useAuthContext } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import PageContainer from "@/components/ui/PageContainer";

const featureCards = [
  {
    number: "01",
    title: "Learn with lessons",
    description: "Follow clear lesson material and video explanations.",
    icon: "book",
  },
  {
    number: "02",
    title: "Practice with purpose",
    description: "Answer questions and get useful feedback as you go.",
    icon: "check",
  },
  {
    number: "03",
    title: "Grow with AI",
    description: "Explore challenging topics with an AI learning assistant.",
    icon: "spark",
  },
];

export default function Home() {
  const { user, isLoading } = useAuthContext();

  return (
    <>
      <PageContainer className="pb-14 pt-10 sm:pb-20 sm:pt-16">
        <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--brand)] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
              A smarter way to build knowledge
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-6xl">
              Learn something new.
              <span className="block text-[var(--brand)]">Remember it longer.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg sm:leading-8">
              Make progress one focused lesson at a time. Practice with
              interactive quizzes, understand your results, and get AI-powered
              help when you need it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {!isLoading && user ? (
                <Button
                  as="link"
                  href={`/${user.role}/dashboard`}
                  variant="danger"
                  size="lg"
                >
                  Open my workspace
                </Button>
              ) : (
                <>
                  <Button as="link" href="/register" variant="danger" size="lg">
                    Start learning
                  </Button>
                  <Button as="link" href="/login" variant="outline" size="lg">
                    Sign in
                  </Button>
                </>
              )}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-2">
                <span className="text-[var(--success)]">✓</span> Learn at your pace
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-[var(--success)]">✓</span> Progress saved as you practice
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div
              aria-hidden="true"
              className="absolute -left-7 top-8 h-28 w-28 rounded-full bg-violet-200/70 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="absolute -right-4 bottom-3 h-36 w-36 rounded-full bg-indigo-200/70 blur-2xl"
            />
            <div className="relative rounded-[2rem] border border-white bg-gradient-to-br from-[#5e51e5] via-[#7267ed] to-[#8578f2] p-5 shadow-[0_30px_80px_-35px_rgba(80,67,200,0.65)] sm:p-7">
              <div className="flex items-center justify-between text-white">
                <div>
                  <p className="text-sm font-medium text-white/75">Your learning space</p>
                  <p className="mt-1 text-xl font-bold">Make every session count</p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                  <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 14.5 9.5 21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
                  </svg>
                </span>
              </div>

              <div className="mt-7 rounded-2xl bg-white p-5 shadow-lg shadow-indigo-950/10 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand)]">
                      LESSON PREVIEW
                    </span>
                    <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
                      JavaScript Fundamentals
                    </h2>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      Learn the building blocks, then put them into practice.
                    </p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-600">
                    {"</>"}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[var(--background)] p-3">
                    <p className="text-xs font-medium text-[var(--text-muted)]">LEARN</p>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      Lesson materials
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--background)] p-3">
                    <p className="text-xs font-medium text-[var(--text-muted)]">PRACTICE</p>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      Helpful feedback
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                  <span className="text-sm text-[var(--text-secondary)]">
                    Ready when you are
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand)] text-white">
                    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-white/90">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                Lessons · Quizzes · AI learning support
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mt-20 sm:mt-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand)]">
              Your learning toolkit
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Everything works together
            </h2>
            <p className="mt-4 text-[var(--text-secondary)]">
              A simple cycle designed to help you understand, practice, and improve.
            </p>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {featureCards.map((feature) => (
              <article
                key={feature.number}
                className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                    {feature.icon === "book" ? (
                      <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22zM4 5.5v14A2.5 2.5 0 0 1 6.5 17H20" />
                      </svg>
                    ) : feature.icon === "check" ? (
                      <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6v4H9zM8 14l2.5 2.5L16 11" />
                      </svg>
                    ) : (
                      <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" />
                      </svg>
                    )}
                  </span>
                  <span className="text-sm font-bold text-[var(--text-muted)]">
                    {feature.number}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[var(--text-primary)]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      </PageContainer>
      <footer className="border-t border-[var(--border)] bg-white">
        <PageContainer className="flex flex-wrap items-center justify-between gap-3 py-5 text-sm text-[var(--text-muted)]">
          <span>QuizApp · Learn at your pace</span>
          <Link href="/register" className="font-semibold text-[var(--brand)] hover:underline">
            Start learning
          </Link>
        </PageContainer>
      </footer>
    </>
  );
}
