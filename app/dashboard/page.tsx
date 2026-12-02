"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/context/AuthContext";
import LoadingSpinner from "@/components/ui/Loading";

export default function Dashboard() {
  const router = useRouter();
  const { user, isLoading } = useAuthContext();

  useEffect(() => {
    if (isLoading) return;
    router.replace(user ? `/${user.role}/dashboard` : "/login");
  }, [isLoading, router, user]);

  return <LoadingSpinner title="Opening your workspace..." />;
}
