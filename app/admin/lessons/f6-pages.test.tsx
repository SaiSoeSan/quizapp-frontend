import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Swal from "sweetalert2";
import { lessonService } from "@/services/lessonService";
import { ApiError } from "@/lib/api";
import type { AdminLessonSummary } from "@/types/lesson";
import AdminLessonsPage from "./page";
import CreateAdminLessonPage from "./create/page";
import EditAdminLessonPage from "./[lessonId]/edit/page";

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
const confirmation = vi.hoisted(() => ({ fire: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useParams: () => ({ lessonId: "2" }),
}));

vi.mock("sweetalert2", () => ({ default: confirmation }));

vi.mock("@/services/lessonService", () => ({
  lessonService: {
    listPublished: vi.fn(),
    getPublishedById: vi.fn(),
    startOrResumeAttempt: vi.fn(),
    listAdmin: vi.fn(),
    getAdminById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const adminLessons: AdminLessonSummary[] = [
  {
    id: 1,
    title: "Published lesson",
    description: "Ready for students.",
    videoUrl: null,
    topic: "JavaScript",
    defaultDifficulty: "beginner",
    status: "published",
    publishedAt: "2026-03-01T10:00:00.000Z",
    createdAt: "2026-03-01T09:00:00.000Z",
    questionCount: 5,
  },
  {
    id: 2,
    title: "Draft lesson",
    description: null,
    videoUrl: null,
    topic: null,
    defaultDifficulty: null,
    status: "draft",
    publishedAt: null,
    createdAt: "2026-03-02T09:00:00.000Z",
    questionCount: 0,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(confirmation.fire).mockResolvedValue({ isConfirmed: true });
});

afterEach(cleanup);

describe("F6 admin lesson pages", () => {
  it("filters lessons by status and shows status and question counts", async () => {
    vi.mocked(lessonService.listAdmin).mockResolvedValue(adminLessons);

    render(<AdminLessonsPage />);

    expect(await screen.findByText("Published lesson")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("published", { selector: "span" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "draft" },
    });

    expect(screen.getByText("Draft lesson")).toBeInTheDocument();
    expect(screen.queryByText("Published lesson")).not.toBeInTheDocument();
  });

  it("surfaces a delete conflict and keeps the lesson listed", async () => {
    vi.mocked(lessonService.listAdmin).mockResolvedValue(adminLessons);
    vi.mocked(lessonService.delete).mockRejectedValue(
      new ApiError(
        409,
        "LESSON_HAS_ANSWERS",
        "This lesson cannot be deleted because it has answered questions.",
      ),
    );

    render(<AdminLessonsPage />);
    const deleteButtons = await screen.findAllByRole("button", {
      name: "Delete",
    });
    fireEvent.click(deleteButtons[0]);

    expect(
      await screen.findByText(
        "This lesson cannot be deleted because it has answered questions.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Published lesson")).toBeInTheDocument();
    expect(lessonService.delete).toHaveBeenCalledWith(1);
    expect(Swal.fire).toHaveBeenCalled();
  });

  it("removes a lesson from the list after confirmed deletion", async () => {
    vi.mocked(lessonService.listAdmin).mockResolvedValue(adminLessons);
    vi.mocked(lessonService.delete).mockResolvedValue();

    render(<AdminLessonsPage />);
    fireEvent.click(
      (await screen.findAllByRole("button", { name: "Delete" }))[1],
    );

    expect(await screen.findByText("Lesson deleted.")).toBeInTheDocument();
    expect(screen.queryByText("Draft lesson")).not.toBeInTheDocument();
    expect(lessonService.delete).toHaveBeenCalledWith(2);
  });

  it("creates a draft after validating required title and YouTube URL", async () => {
    vi.mocked(lessonService.create).mockResolvedValue({
      ...adminLessons[1],
      id: 3,
      title: "Functions",
    });

    render(<CreateAdminLessonPage />);
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "  Functions  " },
    });
    fireEvent.change(screen.getByLabelText("YouTube video URL"), {
      target: { value: "https://www.youtube.com/watch?v=M7lc1UVf-VE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create lesson" }));

    await waitFor(() => {
      expect(lessonService.create).toHaveBeenCalledWith({
        title: "Functions",
        description: "",
        videoUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
        topic: null,
        defaultDifficulty: null,
      });
      expect(navigation.push).toHaveBeenCalledWith("/admin/lessons");
    });
  });

  it("validates the title and YouTube URL before calling the API", async () => {
    render(<CreateAdminLessonPage />);
    fireEvent.change(screen.getByLabelText("YouTube video URL"), {
      target: { value: "https://example.com/video" },
    });
    const form = screen
      .getByRole("button", { name: "Create lesson" })
      .closest("form");
    if (!form) throw new Error("Lesson form was not rendered.");
    fireEvent.submit(form);

    expect(await screen.findByText("A title is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Enter a valid YouTube video URL."),
    ).toBeInTheDocument();
    expect(lessonService.create).not.toHaveBeenCalled();
  });

  it("shows backend field errors in the lesson form", async () => {
    vi.mocked(lessonService.create).mockRejectedValue(
      new ApiError(422, "VALIDATION_FAILED", "Validation failed", [
        { field: "title", message: "Title is already in use." },
      ]),
    );

    render(<CreateAdminLessonPage />);
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Functions" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create lesson" }));

    expect(
      await screen.findByText("Title is already in use."),
    ).toBeInTheDocument();
  });

  it("loads existing lesson fields and updates the lesson", async () => {
    vi.mocked(lessonService.getAdminById).mockResolvedValue(adminLessons[1]);
    vi.mocked(lessonService.update).mockResolvedValue(adminLessons[1]);

    render(<EditAdminLessonPage />);

    expect(await screen.findByLabelText("Title")).toHaveValue("Draft lesson");
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Updated lesson" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(lessonService.update).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ title: "Updated lesson" }),
      );
      expect(navigation.push).toHaveBeenCalledWith("/admin/lessons");
    });
  });
});
