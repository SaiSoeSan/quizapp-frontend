import api from "@/lib/axiosConfig";
import { tokenStorage } from "@/lib/api/tokenStorage";
import {
  LoginRequest,
  LoginResponse,
  ProfileResponse,
  RegisterRequest,
  RegisterResponse,
  UpdateProfileRequest,
  User,
  UserData,
} from "@/types/auth";

export const authService = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>("/auth/login", data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<RegisterResponse> => {
    const response = await api.post<RegisterResponse>("/auth/register", data);
    return response.data;
  },

  getCurrentUser: async (): Promise<ProfileResponse> => {
    const response = await api.get<ProfileResponse>("/auth/me");
    return response.data;
  },

  updateCurrentUser: async (
    data: UpdateProfileRequest,
  ): Promise<ProfileResponse> => {
    const response = await api.put<ProfileResponse>("/auth/me", data);
    return response.data;
  },

  logout: () => tokenStorage.clear(),

  getToken: (): string | null => tokenStorage.getToken(),

  setToken: (token: string) => tokenStorage.setToken(token),

  setUser: (user: User) => tokenStorage.setUser(user),

  setSession: (token: string, user: User) =>
    tokenStorage.setSession(token, user),

  getUser: (): UserData | null => tokenStorage.getUser(),

  isAuthenticated: (): boolean => Boolean(tokenStorage.getToken()),

  getRole: (): string | null => tokenStorage.getUser()?.role ?? null,
};
