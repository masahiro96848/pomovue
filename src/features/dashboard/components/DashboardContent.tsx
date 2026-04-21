"use client";

import { useAuth } from "@/hooks/useAuth";
import { getUserDisplayName } from "@/lib/auth";

export const DashboardContent = () => {
  const { user } = useAuth();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">ダッシュボード</h1>
      <p className="text-muted-foreground mt-2">ようこそ、{getUserDisplayName(user)} さん</p>
    </div>
  );
};
