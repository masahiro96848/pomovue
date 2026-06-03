import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { routes } from "./router";

// RootLayout の AuthProvider が useSession を呼ぶためモックする。
vi.mock("@external/auth/client", () => ({
  authClient: {
    useSession: vi.fn(() => ({ data: null, isPending: false })),
    signOut: vi.fn(),
  },
}));

const renderAt = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
};

describe("router", () => {
  it("/login でログインのプレースホルダを描画する", () => {
    renderAt("/login");
    expect(screen.getByText("ログイン（準備中）")).toBeInTheDocument();
  });

  it("/tasks でタスクのプレースホルダを描画する", () => {
    renderAt("/tasks");
    expect(screen.getByText("タスク（準備中）")).toBeInTheDocument();
  });

  it("未定義パスで NotFound を描画する", () => {
    renderAt("/does-not-exist");
    expect(screen.getByText("ページが見つかりません")).toBeInTheDocument();
  });
});
