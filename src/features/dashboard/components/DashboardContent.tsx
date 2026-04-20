"use client";

import { useAuth } from "@/hooks/useAuth";

export const DashboardContent = () => {
  const { user } = useAuth();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">ダッシュボード</h1>
      <p className="text-muted-foreground mt-2">ようこそ、{user?.name || user?.email} さん</p>
    </div>
  );
};
