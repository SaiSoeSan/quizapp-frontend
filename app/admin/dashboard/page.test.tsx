import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminDashboard from "./page";

const mocks = vi.hoisted(() => ({
  listAdmin: vi.fn(),
  getAnalytics: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuthContext: () => ({ user: { name: "Alex Admin" } }),
}));

vi.mock("@/services/lessonService", () => ({
  lessonService: {
    listAdmin: mocks.listAdmin,
    getAdminLessonAnalytics: mocks.getAnalytics,
  },
}));

describe("AdminDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listAdmin.mockResolvedValue([
      {
        id: 1,
        title: "JavaScript Fundamentals",
        topic: "JavaScript",
        description: null,
        videoUrl: null,
        defaultDifficulty: "beginner",
        status: "published",
        publishedAt: "2026-01-15T12:00:00.000Z",
        createdAt: "2026-01-14T12:00:00.000Z",
        questionCount: 5,
      },
      {
        id: 2,
        title: "Array Methods",
        topic: "JavaScript",
        description: null,
        videoUrl: null,
        defaultDifficulty: "beginner",
        status: "draft",
        publishedAt: null,
        createdAt: "2026-01-14T12:00:00.000Z",
        questionCount: 2,
      },
    ]);
    mocks.getAnalytics.mockImplementation(async (id: number) => ({
      lessonId: id,
      attempts: { started: id === 1 ? 3 : 1, completed: id === 1 ? 2 : 1 },
      averageScore: id === 1 ? 0.75 : 0.5,
      questions: [],
      mostMissed: [],
    }));
  });

  it("summarizes lessons and aggregate performance without student records", async () => {
    render(<AdminDashboard />);

    expect(
      await screen.findByRole("heading", { name: "Welcome, Alex" }),
    ).toBeInTheDocument();
    expect(screen.getByText("67%")).toBeInTheDocument();
    expect(screen.getByText("JavaScript Fundamentals")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create a lesson" }),
    ).toHaveAttribute("href", "/admin/lessons/create");
  });
});
