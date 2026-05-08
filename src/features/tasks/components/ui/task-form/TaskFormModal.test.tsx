import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TaskFormModal } from "./TaskFormModal";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";

// Modal uses <dialog>.showModal() which jsdom doesn't support — render children directly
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

const GOALS: Goal[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "学習",
    color: "#3b82f6",
    status: "active",
    description: null,
    startDate: null,
    endDate: null,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "仕事",
    color: "#10b981",
    status: "active",
    description: null,
    startDate: null,
    endDate: null,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  },
];

function renderModal(props: Partial<React.ComponentProps<typeof TaskFormModal>> = {}) {
  const onSubmit = vi
    .fn<(data: UpdateTaskInput, keepOpen?: boolean) => Promise<void>>()
    .mockResolvedValue(undefined);
  const onClose = vi.fn();
  const result = render(
    <TaskFormModal open goals={GOALS} onClose={onClose} onSubmit={onSubmit} {...props} />,
  );
  return { onSubmit, onClose, ...result };
}

describe("TaskFormModal (tasks)", () => {
  it("タイトルだけで作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/タスク名/), "新しいタスク");
    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.title).toBe("新しいタスク");
    expect(data.priority).toBeUndefined();
    expect(data.goalId).toBeUndefined();
  });

  it("全フィールドを入力して作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/タスク名/), "重要タスク");
    // カスタム Select: トリガーをクリックしてドロップダウンを開き、ゴールを選択
    await user.click(screen.getByRole("button", { name: "なし" }));
    await user.click(screen.getByText(GOALS[0]!.name));
    await user.click(screen.getByText("重要なタスクにする"));

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.title).toBe("重要タスク");
    expect(data.goalId).toBe(GOALS[0]!.id);
    expect(data.priority).toBe("high");
  });

  it("タイトル未入力ではバリデーションエラーが表示され送信されない", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(screen.getByText("タスク名を入力してください")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("重要トグルをON/OFFできる", async () => {
    const user = userEvent.setup();
    renderModal();

    // 初期状態：OFF
    const toggle = screen.getByText("重要なタスクにする");
    const getKnob = () => toggle.nextElementSibling!.querySelector("span")!;
    expect(getKnob().className).toContain("translate-x-1");

    // ON
    await user.click(toggle);
    await waitFor(() => {
      expect(getKnob().className).toContain("translate-x-6");
    });

    // OFF
    await user.click(toggle);
    await waitFor(() => {
      expect(getKnob().className).toContain("translate-x-1");
    });
  });

  it("編集モードで初期値が反映される", async () => {
    renderModal({
      task: {
        id: "t1",
        title: "既存タスク",
        description: "説明文",
        goalId: GOALS[0]!.id,
        milestoneId: null,
        status: "todo",
        priority: "high",
        deadline: null,
        scheduledDate: null,
        scheduledStartTime: null,
        scheduledEndTime: null,
        estimatedPomodoros: null,
        addedToTodayAt: null,
        completedAt: null,
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01",
        pomodoroCount: 0,
        totalMinutes: 0,
        goal: { id: GOALS[0]!.id, name: "学習", color: "#3b82f6" },
      },
    });

    expect(screen.getByLabelText(/タスク名/)).toHaveValue("既存タスク");
    expect(screen.getByLabelText(/説明/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "更新" })).toBeInTheDocument();
  });

  it("編集モードで更新できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal({
      task: {
        id: "t1",
        title: "既存タスク",
        description: "",
        goalId: GOALS[0]!.id,
        milestoneId: null,
        status: "todo",
        priority: null,
        deadline: null,
        scheduledDate: null,
        scheduledStartTime: null,
        scheduledEndTime: null,
        estimatedPomodoros: null,
        addedToTodayAt: null,
        completedAt: null,
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01",
        pomodoroCount: 0,
        totalMinutes: 0,
        goal: { id: GOALS[0]!.id, name: "学習", color: "#3b82f6" },
      },
    });

    const titleInput = screen.getByLabelText(/タスク名/);
    await user.clear(titleInput);
    await user.type(titleInput, "更新タスク");
    await user.click(screen.getByRole("button", { name: "更新" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]![0].title).toBe("更新タスク");
  });

  it("「作成して続ける」で送信後フォームがリセットされる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/タスク名/), "連続タスク");
    await user.click(screen.getByRole("button", { name: "作成して続ける" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]![1]).toBe(true);

    await waitFor(() => {
      expect(screen.getByLabelText(/タスク名/)).toHaveValue("");
    });
  });

  it("scheduledDate が初期値として設定される", () => {
    renderModal({ defaultScheduledDate: "2026-05-05" });
    expect(screen.getByText("5/5（火）")).toBeInTheDocument();
  });
});
