import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { authClient } from "@external/auth/client";
import { useAuth } from "@shared/hooks/useAuth";

import { AuthProvider } from "./AuthProvider";

vi.mock("@external/auth/client", () => ({
  authClient: {
    useSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

const Consumer = () => {
  const { user, isPending } = useAuth();
  if (isPending) return <span>loading</span>;
  return <span>{user ? user.email : "guest"}</span>;
};

const renderWithProvider = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    </MemoryRouter>,
  );

describe("AuthProvider / useAuth", () => {
  it("認証済みユーザーの email を配信する", () => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: { user: { id: "u1", email: "a@b.c" }, session: {} },
      isPending: false,
    } as never);

    renderWithProvider();

    expect(screen.getByText("a@b.c")).toBeInTheDocument();
  });

  it("未認証なら guest を表示する", () => {
    vi.mocked(authClient.useSession).mockReturnValue({
      data: null,
      isPending: false,
    } as never);

    renderWithProvider();

    expect(screen.getByText("guest")).toBeInTheDocument();
  });
});
