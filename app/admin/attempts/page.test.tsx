import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attemptService } from "@/services/attemptService";
import type { AllAttemptsResponse } from "@/types/attempt";
import AdminAttemptsPage from "./page";

vi.mock("@/services/attemptService", () => ({
  attemptService: { getAll: vi.fn() },
}));

const attemptsResponse: AllAttemptsResponse = {
  success: true,
  attempts: [
    {
      id: 22,
      userId: 1,
      lessonId: 1,
      score: 4,
      totalQuestions: 5,
      percentage: 80,
      isSubmitted: true,
      submittedAt: "2026-03-01T10:00:00.000Z",
      createdAt: "2026-03-01T09:00:00.000Z",
      updatedAt: "2026-03-01T10:00:00.000Z",
      user: {
        id: 1,
        firstName: "Taylor",
        lastName: "Student",
        email: "student@demo.quiz",
      },
      lesson: { id: 1, title: "JavaScript Fundamentals" },
    },
  ],
  lessonStats: [
    {
      lessonId: 1,
      totalAttempts: 1,
      totalQuestions: 5,
      averageScore: 80,
      lesson: { id: 1, title: "JavaScript Fundamentals" },
    },
  ],
  total: 1,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(attemptService.getAll).mockResolvedValue(attemptsResponse);
});

afterEach(cleanup);

describe("admin attempts page", () => {
  it("shows lesson-based statistics and attempts from the backend contract", async () => {
    render(<AdminAttemptsPage />);

    expect(
      await screen.findByRole("option", { name: "JavaScript Fundamentals" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /JavaScript Fundamentals/ }),
    );

    expect(await screen.findByText("student@demo.quiz")).toBeInTheDocument();
    expect(attemptService.getAll).toHaveBeenCalledOnce();
  });
});
