"use client";

import { useAuth } from "@/hooks/useAuth";

export const DashboardContent = () => {
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">読み込み中...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">ログインしてください</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="text-3xl font-bold">ダッシュボード</h1>
      <div className="text-muted-foreground space-y-1 text-center">
        <p>ようこそ、{user.name || user.email} さん</p>
        <p className="text-sm">ID: {user.id}</p>
      </div>
      <button
        onClick={signOut}
        className="text-destructive text-sm hover:underline"
      >
        ログアウト
      </button>
    </div>
  );
};
