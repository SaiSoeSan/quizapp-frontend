"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useAuthContext } from "@/context/AuthContext";
import { messageForApiError } from "@/lib/api";
import { aiChatService } from "@/services/aiChatService";
import type { AiChatEntry } from "@/types/aiChat";

const MESSAGE_LIMIT = 4000;

export default function AiChatWidget() {
  const { user, token, isLoading } = useAuthContext();
  const messageId = useId();
  const nextId = useRef(1);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AiChatEntry[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOpen(false);
    setInput("");
    setMessages([]);
    setError(null);
    nextId.current = 1;
  }, [token]);

  useEffect(() => {
    const openAssistant = () => setOpen(true);
    window.addEventListener("quizapp:open-ai-chat", openAssistant);
    return () =>
      window.removeEventListener("quizapp:open-ai-chat", openAssistant);
  }, []);

  if (isLoading || !user || !token) return null;

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = input.trim();
    if (!message) {
      setError("Enter a message before sending.");
      return;
    }
    if (message.length > MESSAGE_LIMIT) {
      setError(`Messages must be ${MESSAGE_LIMIT} characters or fewer.`);
      return;
    }

    const userEntry: AiChatEntry = {
      id: nextId.current++,
      role: "user",
      message,
    };
    setMessages((current) => [...current, userEntry]);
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
      setInput("");
    } catch (requestError) {
      setError(messageForApiError(requestError));
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setInput("");
    setError(null);
    nextId.current = 1;
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <section
          id={`${messageId}-panel`}
          aria-labelledby={`${messageId}-heading`}
          className="absolute bottom-14 right-0 flex max-h-[calc(100vh-6rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
            <h2
              id={`${messageId}-heading`}
              className="font-semibold text-[var(--text-primary)]"
            >
              AI learning assistant
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="rounded px-2 py-1 text-sm text-[var(--text-secondary)] hover:bg-slate-100"
            >
              Close
            </button>
          </header>

          <p className="border-b border-[var(--border)] px-4 py-2 text-xs text-[var(--text-secondary)]">
            Each question is answered on its own.
          </p>

          <div
            role="log"
            aria-label="Chat messages"
            aria-live="polite"
            aria-relevant="additions"
            className="min-h-28 flex-1 space-y-3 overflow-y-auto px-4 py-3"
          >
            {messages.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                Ask a learning question to get started.
              </p>
            ) : (
              messages.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex ${
                    entry.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <p
                    className={`max-w-[90%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm ${
                      entry.role === "user"
                        ? "bg-blue-700 text-white"
                        : "bg-slate-100 text-[var(--text-primary)]"
                    }`}
                  >
                    {entry.message}
                  </p>
                </div>
              ))
            )}
            {sending && (
              <p role="status" className="text-sm text-[var(--text-secondary)]">
                AI is thinking...
              </p>
            )}
          </div>

          {error && (
            <div className="px-4 pb-2">
              <Alert>{error}</Alert>
            </div>
          )}

          <form
            onSubmit={(event) => void sendMessage(event)}
            className="space-y-2 border-t border-[var(--border)] p-3"
          >
            <label
              htmlFor={`${messageId}-input`}
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Message
            </label>
            <textarea
              id={`${messageId}-input`}
              rows={3}
              maxLength={MESSAGE_LIMIT}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                setError(null);
              }}
              disabled={sending}
              className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
            />
            <p className="text-right text-xs text-[var(--text-secondary)]">
              {input.length}/{MESSAGE_LIMIT}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={sending}>
                Send
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={clearChat}
                disabled={sending}
              >
                Clear chat
              </Button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={`${messageId}-panel`}
        className="rounded-full bg-[var(--brand)] px-5 py-3 font-semibold text-white shadow-lg transition hover:bg-[var(--brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
      >
        {open ? "Close AI" : "Ask AI"}
      </button>
    </div>
  );
}
