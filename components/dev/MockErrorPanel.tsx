"use client";

import { useState } from "react";
import {
  forceNextMockAiEvaluationFailure,
  forceNextMockError,
} from "@/lib/api/mockApiClient";
import { isMockMode } from "@/lib/api";

const errorStatuses = ["401", "403", "404", "409", "429", "502", "503", "504"];

export default function MockErrorPanel() {
  const [status, setStatus] = useState("503");
  const [message, setMessage] = useState("");

  if (process.env.NODE_ENV === "production" || !isMockMode) return null;

  const injectError = () => {
    forceNextMockError(Number(status));
    setMessage(`The next mock API request will return ${status}.`);
  };

  const injectEvaluationFailure = () => {
    forceNextMockAiEvaluationFailure();
    setMessage("The next free-text answer will be saved without AI feedback.");
  };

  return (
    <details className="fixed bottom-3 right-3 z-40 w-72 rounded-lg border border-amber-300 bg-white p-3 text-sm shadow-lg">
      <summary className="cursor-pointer font-semibold text-amber-900">
        Mock API tools
      </summary>
      <label className="mt-3 block text-xs font-medium text-gray-700" htmlFor="mock-error-status">
        Force next request to fail
      </label>
      <div className="mt-1 flex gap-2">
        <select
          id="mock-error-status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="min-w-0 flex-1 rounded border border-gray-300 px-2 py-1.5"
        >
          {errorStatuses.map((value) => (
            <option key={value} value={value}>
              HTTP {value}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={injectError}
          className="rounded bg-amber-700 px-3 py-1.5 font-medium text-white hover:bg-amber-800"
        >
          Inject
        </button>
      </div>
      <button
        type="button"
        onClick={injectEvaluationFailure}
        className="mt-2 w-full rounded border border-amber-700 px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-50"
      >
        Simulate saved answer without AI feedback
      </button>
      {message && <p className="mt-2 text-xs text-gray-600">{message}</p>}
      <p className="mt-2 text-xs text-gray-500">
        Demo: student@demo.quiz or admin@demo.quiz / Learn123!
      </p>
    </details>
  );
}
