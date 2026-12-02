"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { aiChatService } from "@/services/aiChatService";
import type { AiChatEntry } from "@/types/aiChat";

const MESSAGE_LIMIT = 4000;
const suggestions = [
  "Explain a difficult concept in simple terms",
  "Give me an analogy to remember a topic",
  "Help me plan a short study session",
];

export default function AiStudyAssistantPage() {
  const inputId = useId();
  const nextId = useRef(1);
  const endOfMessages = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<AiChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    endOfMessages.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = input.trim();
    if (!message) {
      setError("Enter a question before sending.");
      return;
    }
    if (message.length > MESSAGE_LIMIT) {
      setError(`Messages must be ${MESSAGE_LIMIT} characters or fewer.`);
      return;
    }

    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", message },
    ]);
    setInput("");
    setError(null);
    setSending(true);

    try {
      const response = await aiChatService.sendMessage(message);
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          message: response.message,
        },
      ]);
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setSending(false);
    }
  };

  const clearConversation = () => {
    setMessages([]);
    setInput("");
    setError(null);
    nextId.current = 1;
  };

  return (
    <PageContainer className="space-y-7">
      <header className="rounded-[1.75rem] bg-gradient-to-r from-[#5548d8] via-[#7165e7] to-[#8478ef] p-6 text-white shadow-lg shadow-indigo-900/10 sm:p-8">
        <p className="text-sm font-semibold text-white/75">
          AI STUDY ASSISTANT
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          A little help goes a long way.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
          Ask questions about a topic, request a simpler explanation, or get an
          analogy that makes a new idea easier to remember.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(17rem,0.7fr)_minmax(0,1.3fr)]">
        <aside className="space-y-5">
          <Card>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Try asking
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Choose a prompt to get started, or write your own question.
            </p>
            <div className="mt-4 space-y-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setInput(suggestion);
                    setError(null);
                  }}
                  className="w-full rounded-xl border border-[var(--border)] px-3 py-3 text-left text-sm text-[var(--text-secondary)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Card>
          <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4">
            <p className="text-sm font-semibold text-violet-950">
              Helpful to know
            </p>
            <p className="mt-1 text-sm leading-6 text-violet-900/80">
              Each message is answered independently. The conversation shown
              here is local to this page and is not sent as context with later
              questions.
            </p>
          </div>
        </aside>

        <Card className="flex min-h-[32rem] flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
            <div>
              <h2 className="font-bold text-[var(--text-primary)]">
                Learning conversation
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                AI responses can make mistakes. Check important facts.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={clearConversation}
              disabled={sending || messages.length === 0}
            >
              Clear
            </Button>
          </div>

          <div
            role="log"
            aria-label="Study assistant conversation"
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 space-y-4 overflow-y-auto bg-[var(--background)]/70 px-4 py-5 sm:px-6"
          >
            {messages.length === 0 ? (
              <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <svg aria-hidden="true" className="h-7 w-7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" viewBox="0 0 24 24">
                    <path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" />
                  </svg>
                </span>
                <p className="mt-4 font-semibold text-[var(--text-primary)]">
                  What are you learning today?
                </p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Your assistant is ready to help explain a topic.
                </p>
              </div>
            ) : (
              messages.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex ${
                    entry.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                      entry.role === "user"
                        ? "bg-[var(--brand)] text-white"
                        : "border border-[var(--border)] bg-white text-[var(--text-primary)]"
                    }`}
                  >
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wide opacity-70">
                      {entry.role === "user" ? "You" : "Study assistant"}
                    </p>
                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                      {entry.message}
                    </p>
                  </div>
                </div>
              ))
            )}
            {sending && (
              <p role="status" className="text-sm text-[var(--text-secondary)]">
                Your assistant is thinking...
              </p>
            )}
            <div ref={endOfMessages} />
          </div>

          {error && (
            <div className="px-4 pt-3 sm:px-6">
              <Alert>{error}</Alert>
            </div>
          )}
          <form
            onSubmit={(event) => void sendMessage(event)}
            className="border-t border-[var(--border)] bg-white p-4 sm:p-5"
          >
            <label
              htmlFor={`${inputId}-message`}
              className="sr-only"
            >
              Ask a learning question
            </label>
            <div className="flex items-end gap-3">
              <textarea
                id={`${inputId}-message`}
                rows={2}
                maxLength={MESSAGE_LIMIT}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  setError(null);
                }}
                disabled={sending}
                placeholder="Ask a learning question..."
                className="min-h-12 flex-1 resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--brand)] disabled:opacity-60"
              />
              <Button type="submit" loading={sending} className="min-h-12">
                Send
              </Button>
            </div>
            <p className="mt-2 text-right text-xs text-[var(--text-muted)]">
              {input.length}/{MESSAGE_LIMIT}
            </p>
          </form>
        </Card>
      </div>
    </PageContainer>
  );
}
