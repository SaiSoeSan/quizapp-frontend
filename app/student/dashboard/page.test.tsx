import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StudentDashboard from "./page";

const mocks = vi.hoisted(() => ({
  listPublished: vi.fn(),
  listAttempts: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuthContext: () => ({ user: { name: "Taylor Student" } }),
}));

vi.mock("@/services/lessonService", () => ({
  lessonService: { listPublished: mocks.listPublished },
}));

vi.mock("@/services/attemptService", () => ({
  attemptService: { list: mocks.listAttempts },
}));

describe("StudentDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listPublished.mockResolvedValue([
      {
        id: 1,
        title: "JavaScript Fundamentals",
        description: "Core JavaScript concepts.",
        videoUrl: null,
        topic: "JavaScript",
        defaultDifficulty: "beginner",
        publishedAt: null,
      },
    ]);
    mocks.listAttempts.mockResolvedValue({
      attempts: [
        {
          id: 4,
          lessonId: 1,
          status: "completed",
          score: 4,
          totalQuestions: 5,
          startedAt: "2026-01-15T12:00:00.000Z",
          completedAt: "2026-01-15T12:15:00.000Z",
          createdAt: "2026-01-15T12:00:00.000Z",
        },
      ],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
  });

  it("shows a personalized dashboard from saved lesson and attempt data", async () => {
    render(<StudentDashboard />);

    expect(
      await screen.findByRole("heading", { name: "Welcome back, Taylor" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("JavaScript Fundamentals").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("80%")).toHaveLength(2);
    expect(
      screen.getByRole("link", { name: "Open AI quiz practice" }),
    ).toHaveAttribute("href", "/student/practice");
  });
});
