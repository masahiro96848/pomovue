import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { QueryProvider } from "@shared/providers/QueryProvider";

import { routes } from "./router";

// RootLayout の AuthProvider が useSession を、各グループの loader が fetchSession を呼ぶためモックする。
vi.mock("@external/auth/client", () => ({
  authClient: {
    useSession: vi.fn(() => ({ data: null, isPending: false })),
    signOut: vi.fn(),
  },
}));
vi.mock("@external/auth/session", () => ({ fetchSession: vi.fn() }));

// /tasks 画面はマウント時に tasks / goals を取得する。ルーティングの検証が目的のため API はモックする。
vi.mock("@/components/pages/tasks/today/api/tasks", () => ({
  fetchCalendarTasks: vi.fn(() => Promise.resolve([])),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));
vi.mock("@/components/pages/tasks/today/api/goals", () => ({
  fetchGoals: vi.fn(() => Promise.resolve([])),
}));
// 認証エリアの常駐 PomodoroProvider がマウント時に今日の統計を取得するためモックする。
vi.mock("@shared/pomodoro/api/todayStats", () => ({
  fetchTodayPomodoroStats: vi.fn(() => Promise.resolve({ completedCount: 0, totalMinutes: 0 })),
}));

import { fetchSession } from "@external/auth/session";

const renderAt = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryProvider>
      <RouterProvider router={router} />
    </QueryProvider>,
  );
};

describe("router", () => {
  it("/login（未認証）でログイン画面を描画する", async () => {
    vi.mocked(fetchSession).mockResolvedValue(null); // guestLoader を通過

    renderAt("/login");

    expect(await screen.findByRole("heading", { name: "おかえりなさい" })).toBeInTheDocument();
  });

  it("/tasks（認証・オンボ済み）でタスクのカレンダー画面を描画する", async () => {
    vi.mocked(fetchSession).mockResolvedValue({
      user: { id: "u1", email: "a@b.c", onboardedAt: "2026-06-01T00:00:00.000Z" },
      session: {},
    } as never); // authedLoader を通過

    renderAt("/tasks");

    expect(await screen.findByRole("button", { name: "今日" })).toBeInTheDocument();
    expect(screen.getByText("4:00")).toBeInTheDocument();
  });

  it("/privacy（公開）でプライバシーポリシーを描画する", async () => {
    renderAt("/privacy");

    expect(
      await screen.findByRole("heading", { name: "プライバシーポリシー", level: 1 }),
    ).toBeInTheDocument();
  });

  it("/terms（公開）で利用規約を描画する", async () => {
    renderAt("/terms");

    expect(await screen.findByRole("heading", { name: "利用規約", level: 1 })).toBeInTheDocument();
  });

  it("未定義パスで NotFound を描画する", async () => {
    renderAt("/does-not-exist");

    expect(await screen.findByText("ページが見つかりません")).toBeInTheDocument();
  });
});
