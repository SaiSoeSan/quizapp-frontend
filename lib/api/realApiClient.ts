import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type Method,
} from "axios";
import { toApiError } from "./errors";
import { notifyUnauthorized, tokenStorage } from "./tokenStorage";
import type {
  ApiHttpClient,
  ApiRequestConfig,
  ApiResponse,
} from "./types";

const createHttpClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
    headers: { "Content-Type": "application/json" },
  });

  client.interceptors.request.use((config) => {
    const token = tokenStorage.getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  return client;
};

const request = async <T>(
  client: AxiosInstance,
  method: Method,
  path: string,
  body?: unknown,
  config?: ApiRequestConfig,
): Promise<ApiResponse<T>> => {
  try {
    const axiosConfig: AxiosRequestConfig = { params: config?.params };
    const response = await client.request<T>({
      ...axiosConfig,
      method,
      url: path,
      ...(body === undefined ? {} : { data: body }),
    });
    return { data: response.data, status: response.status };
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status === 401 && tokenStorage.getToken()) {
      notifyUnauthorized();
    }
    throw apiError;
  }
};

export const createRealApiClient = (): ApiHttpClient => {
  const client = createHttpClient();
  return {
    get: <T>(path: string, config?: ApiRequestConfig) =>
      request<T>(client, "GET", path, undefined, config),
    post: <T>(path: string, body?: unknown, config?: ApiRequestConfig) =>
      request<T>(client, "POST", path, body, config),
    put: <T>(path: string, body?: unknown, config?: ApiRequestConfig) =>
      request<T>(client, "PUT", path, body, config),
    delete: <T>(path: string, config?: ApiRequestConfig) =>
      request<T>(client, "DELETE", path, undefined, config),
  };
};
