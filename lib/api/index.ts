import type { ApiHttpClient } from "./types";
import { createMockApiClient } from "./mockApiClient";
import { createRealApiClient } from "./realApiClient";

export type ApiMode = "mock" | "live";

export const apiMode: ApiMode =
  process.env.NEXT_PUBLIC_API_MODE === "live" ? "live" : "mock";

export const isMockMode = apiMode === "mock";

export const apiClient: ApiHttpClient = isMockMode
  ? createMockApiClient()
  : createRealApiClient();

export { ApiError, messageForApiError, toApiError } from "./errors";
