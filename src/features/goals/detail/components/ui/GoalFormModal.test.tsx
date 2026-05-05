import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GoalFormModal } from "./GoalFormModal";

import type { Goal } from "../../types/goal";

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

// Select component uses PiCaretDownBold etc. — mock to a simple native select
vi.mock("@shared/components/ui/Select", () => ({
  Select: ({
    value,
    onChange,
    options,
  }: {
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string }[];
  }) => (
    <select
      aria-label="ステータス"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

const EXISTING_GOAL: Goal = {
  id: "g1",
  name: "学習ゴール",
  description: "プログラミング学習",
  color: "#3b82f6",
  status: "active",
  startDate: "2026-01-01",
  endDate: "2026-12-31",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

function renderModal(props: Partial<React.ComponentProps<typeof GoalFormModal>> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const result = render(
    <GoalFormModal open onClose={onClose} onSubmit={onSubmit} {...props} />,
  );
  return { onSubmit, onClose, ...result };
}

describe("GoalFormModal", () => {
  it("ゴール名だけで作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/ゴール名/), "新しいゴール");
    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.name).toBe("新しいゴール");
  });

  it("全フィールドを入力して作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/ゴール名/), "フルゴール");
    await user.type(screen.getByLabelText(/説明/), "詳細な説明");

    // カラー選択（Purple）
    await user.click(screen.getByTitle("Purple"));

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.name).toBe("フルゴール");
    expect(data.description).toBe("詳細な説明");
    expect(data.color).toBe("#8b5cf6");
  });

  it("ゴール名未入力ではバリデーションエラーが表示される", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(screen.getByText("ゴール名を入力してください")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("編集モードで初期値が反映される", () => {
    renderModal({ goal: EXISTING_GOAL });

    expect(screen.getByLabelText(/ゴール名/)).toHaveValue("学習ゴール");
    expect(screen.getByLabelText(/説明/)).toHaveValue("プログラミング学習");
    expect(screen.getByRole("button", { name: "更新" })).toBeInTheDocument();
  });

  it("編集モードでステータス変更が反映される", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal({ goal: EXISTING_GOAL });

    await user.selectOptions(screen.getByLabelText(/ステータス/), "completed");
    await user.click(screen.getByRole("button", { name: "更新" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]![0].status).toBe("completed");
  });

  it("編集モードで更新できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal({ goal: EXISTING_GOAL });

    const nameInput = screen.getByLabelText(/ゴール名/);
    await user.clear(nameInput);
    await user.type(nameInput, "更新ゴール");
    await user.click(screen.getByRole("button", { name: "更新" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]![0].name).toBe("更新ゴール");
  });

  it("カラー選択でリングが表示される", async () => {
    const user = userEvent.setup();
    renderModal();

    const redButton = screen.getByTitle("Red");
    await user.click(redButton);

    await waitFor(() => {
      expect(redButton.className).toContain("ring-2");
    });
  });
});
