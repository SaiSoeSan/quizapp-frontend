"use client";

import {
  useContext,
  createContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import type { User, UserData } from "@/types/auth";

interface AuthContextType {
  user: UserData | null;
  token: string | null;
  isLoading: boolean;
  setSession: (token: string, user: User) => void;
  logout: () => void;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getAuthSnapshot = () => {
  const token = authService.getToken();
  const user = authService.getUser();
  return token && user
    ? `ready:${JSON.stringify({ token, user })}`
    : "ready:null";
};

const getServerAuthSnapshot = () => "loading";

const subscribeToAuthChanges = (callback: () => void) => {
  window.addEventListener("quizapp:auth-change", callback);
  return () => window.removeEventListener("quizapp:auth-change", callback);
};

export function AuthContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const snapshot = useSyncExternalStore(
    subscribeToAuthChanges,
    getAuthSnapshot,
    getServerAuthSnapshot,
  );
  const session = useMemo(() => {
    if (!snapshot.startsWith("ready:") || snapshot === "ready:null") return null;
    return JSON.parse(snapshot.slice("ready:".length)) as {
      token: string;
      user: UserData;
    };
  }, [snapshot]);
  const user = session?.user ?? null;
  const token = session?.token ?? null;
  const isLoading = snapshot === "loading";

  useEffect(() => {
    const handleUnauthorized = () =>
      router.replace("/login?reason=session-expired");

    window.addEventListener("quizapp:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("quizapp:unauthorized", handleUnauthorized);
  }, [router]);

  const setSession = (newToken: string, newUser: User) => {
    authService.setSession(newToken, newUser);
  };

  const logout = () => {
    authService.logout();
    router.replace("/login");
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, setSession, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error(
      "useAuthContext must be used within an AuthContextProvider",
    );
  }
  return context;
}
