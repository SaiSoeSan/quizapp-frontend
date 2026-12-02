import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { aiChatService } from "@/services/aiChatService";
import AiChatWidget from "./AiChatWidget";

const authState = vi.hoisted(() => ({
  user: { name: "Demo user", role: "student" as "student" | "admin" },
  token: "mock-token",
  isLoading: false,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuthContext: () => authState,
}));

vi.mock("@/services/aiChatService", () => ({
  aiChatService: { sendMessage: vi.fn() },
}));

beforeEach(() => {
  authState.user = { name: "Demo user", role: "student" };
  authState.token = "mock-token";
  authState.isLoading = false;
  vi.clearAllMocks();
  vi.mocked(aiChatService.sendMessage).mockImplementation(async (message) => ({
    message: `Answer: ${message}`,
  }));
});

afterEach(cleanup);

describe("AI chat widget", () => {
  it.each(["student", "admin"] as const)(
    "is available to %s users",
    (role) => {
      authState.user = { name: "Demo user", role };
      render(<AiChatWidget />);
      expect(
        screen.getByRole("button", { name: "Ask AI" }),
      ).toBeInTheDocument();
    },
  );

  it("sends only the latest message and keeps plain-text replies in local state", async () => {
    vi.mocked(aiChatService.sendMessage)
      .mockResolvedValueOnce({ message: "First answer" })
      .mockResolvedValueOnce({
        message: "<script>alert('not markup')</script>",
      });
    render(<AiChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: "Ask AI" }));

    expect(
      screen.getByText("Each question is answered on its own."),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "First question" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("First answer")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Second question" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    const literalReply = await screen.findByText(
      "<script>alert('not markup')</script>",
    );
    expect(literalReply.tagName.toLowerCase()).toBe("p");
    expect(document.querySelector("script")).toBeNull();
    expect(vi.mocked(aiChatService.sendMessage).mock.calls).toEqual([
      ["First question"],
      ["Second question"],
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Clear chat" }));
    expect(screen.queryByText("First answer")).not.toBeInTheDocument();
    expect(screen.queryByText("Second question")).not.toBeInTheDocument();
  });

  it("shows a typing state and API errors", async () => {
    let resolveResponse: ((response: { message: string }) => void) | undefined;
    vi.mocked(aiChatService.sendMessage).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveResponse = resolve;
        }),
    );
    render(<AiChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: "Ask AI" }));
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Explain arrays." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(screen.getByRole("status")).toHaveTextContent("AI is thinking...");
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    resolveResponse?.({ message: "An ordered collection of values." });
    expect(
      await screen.findByText("An ordered collection of values."),
    ).toBeInTheDocument();

    vi.mocked(aiChatService.sendMessage).mockRejectedValue(
      new ApiError(503, "MISSING_CONFIG", "Private provider detail"),
    );
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Why did that fail?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(
      await screen.findByText("The AI feature is unavailable right now."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Private provider detail")).not.toBeInTheDocument();
  });

  it("requires non-whitespace input and exposes the 4000-character limit", async () => {
    render(<AiChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: "Ask AI" }));
    const input = screen.getByLabelText("Message");
    expect(input).toHaveAttribute("maxLength", "4000");
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByText("Enter a message before sending."),
    ).toBeInTheDocument();
    expect(aiChatService.sendMessage).not.toHaveBeenCalled();
  });
});
