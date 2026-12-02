export type HttpMethod = "get" | "post" | "put" | "delete";

export interface ApiResponse<T> {
  data: T;
  status: number;
}

export interface ApiRequestConfig {
  params?: Record<string, string | number | boolean | undefined>;
}

export interface ApiHttpClient {
  get<T>(path: string, config?: ApiRequestConfig): Promise<ApiResponse<T>>;
  post<T>(
    path: string,
    body?: unknown,
    config?: ApiRequestConfig,
  ): Promise<ApiResponse<T>>;
  put<T>(
    path: string,
    body?: unknown,
    config?: ApiRequestConfig,
  ): Promise<ApiResponse<T>>;
  delete<T>(path: string, config?: ApiRequestConfig): Promise<ApiResponse<T>>;
}

export interface ApiFieldError {
  field?: string;
  questionId?: number | null;
  message: string;
}

export interface ApiErrorPayload {
  success: false;
  code?: string;
  message?: string;
  errors?: unknown[];
}
