import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@/types/auth";
import { authService } from "@/services/authService";
import ProfilePage from "./ProfilePage";

const mocks = vi.hoisted(() => ({
  setSession: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuthContext: () => ({
    token: "profile-token",
    setSession: mocks.setSession,
  }),
}));

vi.mock("@/services/authService", () => ({
  authService: {
    getCurrentUser: vi.fn(),
    updateCurrentUser: vi.fn(),
  },
}));

const profile: User = {
  id: 8,
  email: "student@example.test",
  phone: "",
  firstName: "Taylor",
  lastName: "Student",
  role: "student",
  createdAt: "2026-01-15T12:00:00.000Z",
  updatedAt: "2026-01-15T12:00:00.000Z",
  deletedAt: null,
};

describe("ProfilePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      success: true,
      user: profile,
    });
    vi.mocked(authService.updateCurrentUser).mockResolvedValue({
      success: true,
      message: "Profile updated successfully",
      user: { ...profile, firstName: "Riley", phone: "555-0101" },
    });
  });

  it("loads the current profile and saves editable fields into the session", async () => {
    render(<ProfilePage />);

    const firstName = await screen.findByLabelText("First name");
    expect(firstName).toHaveValue("Taylor");
    expect(screen.getByLabelText("Email")).toHaveValue(profile.email);

    fireEvent.change(firstName, { target: { value: "Riley" } });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "555-0101" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(authService.updateCurrentUser).toHaveBeenCalledWith({
        firstName: "Riley",
        lastName: "Student",
        phone: "555-0101",
      });
    });
    expect(mocks.setSession).toHaveBeenCalledWith("profile-token", {
      ...profile,
      firstName: "Riley",
      phone: "555-0101",
    });
    expect(
      await screen.findByText("Your profile has been updated."),
    ).toBeInTheDocument();
  });
});
