import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MilestoneFormModal } from "./MilestoneFormModal";

import type { Milestone } from "../../../types/milestone";

vi.mock("@shared/components/ui/Modal", () => ({
  Modal: ({
    open,
    title,
    children,
    footer,
  }: {
    open: boolean;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
  }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        {children}
        {footer && <div data-testid="modal-footer">{footer}</div>}
      </div>
    ) : null,
}));

const EXISTING_MILESTONE: Milestone = {
  id: "m1",
  goalId: "g1",
  title: "MVP リリース",
  description: "最初のリリース",
  status: "open",
  startDate: "2026-01-01",
  endDate: "2026-03-31",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

function renderModal(props: Partial<React.ComponentProps<typeof MilestoneFormModal>> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const result = render(
    <MilestoneFormModal open onClose={onClose} onSubmit={onSubmit} {...props} />,
  );
  return { onSubmit, onClose, ...result };
}

describe("MilestoneFormModal", () => {
  it("タイトルだけで作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/マイルストーン名/), "新マイルストーン");
    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.title).toBe("新マイルストーン");
  });

  it("全フィールドを入力して作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/マイルストーン名/), "フルMS");
    await user.type(screen.getByLabelText(/説明/), "詳細な説明");

    const start = document.getElementById("milestone-start-date") as HTMLInputElement;
    const end = document.getElementById("milestone-end-date") as HTMLInputElement;
    await user.type(start, "2026-04-01");
    await user.type(end, "2026-06-30");

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.title).toBe("フルMS");
    expect(data.description).toBe("詳細な説明");
    expect(data.startDate).toBe("2026-04-01");
    expect(data.endDate).toBe("2026-06-30");
  });

  it("タイトル未入力ではバリデーションエラーが表示される", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(screen.getByText("マイルストーン名を入力してください")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("編集モードで初期値が反映される", () => {
    renderModal({ milestone: EXISTING_MILESTONE });

    expect(screen.getByLabelText(/マイルストーン名/)).toHaveValue("MVP リリース");
    expect(screen.getByLabelText(/説明/)).toHaveValue("最初のリリース");
    expect(screen.getByRole("button", { name: "更新" })).toBeInTheDocument();
  });

  it("編集モードで更新できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal({ milestone: EXISTING_MILESTONE });

    const titleInput = screen.getByLabelText(/マイルストーン名/);
    await user.clear(titleInput);
    await user.type(titleInput, "更新MS");
    await user.click(screen.getByRole("button", { name: "更新" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]![0].title).toBe("更新MS");
  });

  it("キャンセルボタンで onClose が呼ばれる", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole("button", { name: "キャンセル" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
