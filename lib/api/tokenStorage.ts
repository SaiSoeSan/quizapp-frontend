import type { User } from "@/types/auth";
import type { UserData } from "@/types/auth";

const isBrowser = () => typeof document !== "undefined";

const readCookie = (name: string): string | null => {
  if (!isBrowser()) return null;
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));
  if (!cookie) return null;
  try {
    return decodeURIComponent(cookie.slice(prefix.length));
  } catch {
    return null;
  }
};

const writeCookie = (name: string, value: string) => {
  if (!isBrowser()) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=604800; Path=/; SameSite=Lax${secure}`;
};

const removeCookie = (name: string) => {
  if (!isBrowser()) return;
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
};

const notifyAuthChanged = () => {
  if (isBrowser()) window.dispatchEvent(new Event("quizapp:auth-change"));
};

export const tokenStorage = {
  getToken: () => readCookie("token"),

  getUser: (): UserData | null => {
    const value = readCookie("user");
    if (!value) return null;
    try {
      const parsed: unknown = JSON.parse(value);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "name" in parsed &&
        typeof parsed.name === "string" &&
        "role" in parsed &&
        (parsed.role === "student" || parsed.role === "admin")
      ) {
        return { name: parsed.name, role: parsed.role };
      }
      return null;
    } catch {
      return null;
    }
  },

  setToken: (token: string) => {
    writeCookie("token", token);
    notifyAuthChanged();
  },

  setUser: (user: User) => {
    writeCookie(
      "user",
      JSON.stringify({
        name: `${user.firstName} ${user.lastName}`.trim(),
        role: user.role,
      }),
    );
    notifyAuthChanged();
  },

  setSession: (token: string, user: User) => {
    writeCookie("token", token);
    writeCookie(
      "user",
      JSON.stringify({
        name: `${user.firstName} ${user.lastName}`.trim(),
        role: user.role,
      }),
    );
    notifyAuthChanged();
  },

  clear: () => {
    removeCookie("token");
    removeCookie("user");
    notifyAuthChanged();
  },
};

export const notifyUnauthorized = () => {
  tokenStorage.clear();
  if (isBrowser()) {
    window.dispatchEvent(new Event("quizapp:unauthorized"));
  }
};
