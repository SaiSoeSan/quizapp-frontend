"use client";

import type { ReactNode } from "react";
import AiChatWidget from "@/components/ai/AiChatWidget";
import { AuthContextProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthContextProvider>
      <ToastProvider>
        {children}
        <AiChatWidget />
      </ToastProvider>
    </AuthContextProvider>
  );
}
