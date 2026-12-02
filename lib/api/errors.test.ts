import { describe, expect, it } from "vitest";
import { ApiError, messageForApiError, toApiError } from "./errors";

describe("API error handling", () => {
  it.each([
    [400, "Please correct the highlighted fields."],
    [401, "Please check your sign-in details, then try again."],
    [403, "You don't have access to this page."],
    [404, "We couldn't find that."],
    [409, "Conflict"],
    [422, "Please correct the highlighted fields."],
    [429, "You're going fast. Try again in a moment."],
    [500, "Something went wrong. Please try again."],
    [502, "The AI couldn't produce a valid response. Try again."],
    [503, "The AI feature is unavailable right now."],
    [504, "That took too long. Please try again."],
  ])("maps HTTP %s to a safe message", (status, expected) => {
    const error = new ApiError(
      status,
      `HTTP_${status}`,
      status === 409 ? "Conflict" : "Internal service detail",
    );
    expect(messageForApiError(error)).toBe(expected);
  });

  it("normalizes backend validation fields without exposing an unknown error", () => {
    const error = toApiError({
      response: {
        status: 422,
        data: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          errors: [{ path: "topic", msg: "Topic is required." }],
        },
      },
    });

    expect(error).toMatchObject({
      status: 422,
      code: "VALIDATION_ERROR",
      errors: [{ field: "topic", message: "Topic is required." }],
    });
    expect(messageForApiError(error)).toBe("Please correct the highlighted fields.");
  });

  it("preserves question readiness issues from publish conflicts", () => {
    const error = toApiError({
      response: {
        status: 409,
        data: {
          message: "Lesson is not ready to publish",
          errors: [
            { questionId: 42, problem: "Exactly one option must be correct" },
          ],
        },
      },
    });

    expect(error.errors).toEqual([
      {
        questionId: 42,
        message: "Exactly one option must be correct",
      },
    ]);
  });

  it("uses safe guidance for network errors and preserves conflict details", () => {
    expect(messageForApiError(new Error("socket error"))).toBe(
      "Can't reach the server.",
    );
    expect(
      messageForApiError(
        new ApiError(409, "LESSON_NOT_READY", "Add questions before publishing."),
      ),
    ).toBe("Add questions before publishing.");
  });
});
