"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/context/AuthContext";
import LoadingSpinner from "@/components/ui/Loading";

interface RouteGuardProps {
  children: React.ReactNode;
  allowedRole: "admin" | "student";
}

export default function RouteGuard({ children, allowedRole }: RouteGuardProps) {
  const router = useRouter();
  const { user, token, isLoading } = useAuthContext();

  const isAuthenticated = !!token && !!user;
  const hasCorrectRole = user?.role === allowedRole;
  const isAuthorized = isAuthenticated && hasCorrectRole;

  useEffect(() => {
    // Wait for auth context to finish loading
    if (isLoading) return;

    // Not logged in
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!hasCorrectRole) {
      router.replace("/not-allowed");
    }
  }, [isAuthenticated, hasCorrectRole, isLoading, user?.role, router]);

  if (isLoading) {
    return <LoadingSpinner title="Loading..." />;
  }

  if (!isAuthorized) {
    return <LoadingSpinner title="Redirecting..." />;
  }

  return <>{children}</>;
}
