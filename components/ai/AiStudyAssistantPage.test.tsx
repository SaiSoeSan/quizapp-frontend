import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aiChatService } from "@/services/aiChatService";
import AiStudyAssistantPage from "./AiStudyAssistantPage";

vi.mock("@/services/aiChatService", () => ({
  aiChatService: { sendMessage: vi.fn() },
}));

describe("AiStudyAssistantPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(aiChatService.sendMessage).mockResolvedValue({
      message: "A variable is a named place to store a value.",
    });
  });

  it("sends a single prompt to the chat API and displays the response", async () => {
    render(<AiStudyAssistantPage />);

    fireEvent.change(screen.getByLabelText("Ask a learning question"), {
      target: { value: "Explain variables simply" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(aiChatService.sendMessage).toHaveBeenCalledWith(
        "Explain variables simply",
      );
    });
    expect(
      await screen.findByText("A variable is a named place to store a value."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Each message is answered independently/),
    ).toBeInTheDocument();
  });
});
