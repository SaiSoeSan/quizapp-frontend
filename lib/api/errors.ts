import type { ApiFieldError } from "./types";

const defaultMessages: Record<number, string> = {
  400: "Please correct the highlighted fields.",
  401: "Please check your sign-in details, then try again.",
  403: "You don't have access to this page.",
  404: "We couldn't find that.",
  409: "This action conflicts with the current state.",
  429: "You're going fast. Try again in a moment.",
  422: "Please correct the highlighted fields.",
  502: "The AI couldn't produce a valid response. Try again.",
  503: "The AI feature is unavailable right now.",
  504: "That took too long. Please try again.",
  500: "Something went wrong. Please try again.",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const normalizeFieldErrors = (value: unknown): ApiFieldError[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item === "string") return [{ message: item }];
    if (!isRecord(item)) return [];
    const message = item.message ?? item.msg ?? item.problem;
    if (typeof message !== "string") return [];
    const field = item.field ?? item.path ?? item.param;
    const questionId = item.questionId;
    return [
      {
        ...(typeof field === "string" ? { field } : {}),
        ...(typeof questionId === "number" || questionId === null
          ? { questionId }
          : {}),
        message,
      },
    ];
  });
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: ApiFieldError[];

  constructor(
    status: number,
    code: string,
    message: string,
    errors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;

  const response = isRecord(error) ? error.response : undefined;
  const status =
    isRecord(response) && typeof response.status === "number"
      ? response.status
      : 0;
  const data = isRecord(response) ? response.data : undefined;
  const payload = isRecord(data) ? data : {};
  const message =
    typeof payload.message === "string"
      ? payload.message
      : status === 0
        ? "Can't reach the server."
        : defaultMessages[status] || "Something went wrong. Please try again.";
  const code =
    typeof payload.code === "string"
      ? payload.code
      : status === 0
        ? "NETWORK_ERROR"
        : `HTTP_${status}`;

  return new ApiError(status, code, message, normalizeFieldErrors(payload.errors));
};

export const messageForApiError = (error: unknown): string => {
  const apiError = toApiError(error);
  if (apiError.status === 409 && apiError.message) return apiError.message;
  return (
    defaultMessages[apiError.status] ||
    (apiError.status >= 500
      ? "Something went wrong. Please try again."
      : apiError.message)
  );
};

export const getDefaultApiMessage = (status: number): string =>
  defaultMessages[status] || "Something went wrong. Please try again.";
