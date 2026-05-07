import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TaskFormModal } from "./TaskFormModal";

import type { Milestone } from "../../../types/milestone";
import type { Task } from "../../../types/task";

vi.mock("@shared/components/ui/Modal", () => ({
  Modal: ({
    open,
    title,
    children,
  }: {
    open: boolean;
    title: string;
    children: React.ReactNode;
  }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        {children}
      </div>
    ) : null,
}));

const GOAL_ID = "00000000-0000-4000-8000-000000000001";
const MILESTONE_ID = "00000000-0000-4000-8000-000000000010";

const MILESTONES: Milestone[] = [
  {
    id: MILESTONE_ID,
    goalId: GOAL_ID,
    title: "MVP リリース",
    description: null,
    status: "open",
    startDate: null,
    endDate: null,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  },
];

const EXISTING_TASK: Task = {
  id: "00000000-0000-4000-8000-000000000099",
  goalId: GOAL_ID,
  milestoneId: MILESTONE_ID,
  title: "既存タスク",
  description: "説明",
  status: "todo",
  priority: "high",
  deadline: "2026-06-01",
  scheduledDate: null,
  scheduledStartTime: null,
  scheduledEndTime: null,
  estimatedPomodoros: null,
  addedToTodayAt: null,
  completedAt: null,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

function renderModal(props: Partial<React.ComponentProps<typeof TaskFormModal>> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const result = render(
    <TaskFormModal
      open
      onClose={onClose}
      onSubmit={onSubmit}
      goalId={GOAL_ID}
      milestones={MILESTONES}
      {...props}
    />,
  );
  return { onSubmit, onClose, ...result };
}

describe("TaskFormModal (goals/detail)", () => {
  it("タイトルだけで作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/タスク名/), "新タスク");
    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.title).toBe("新タスク");
    expect(data.priority).toBeUndefined();
  });

  it("全フィールドを入力して作成できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText(/タスク名/), "重要タスク");
    // Select コンポーネント: トリガーをクリックしてオプションを選択
    await user.click(screen.getByRole("button", { name: /なし/ }));
    await user.click(screen.getByRole("button", { name: /MVP リリース/ }));
    await user.type(screen.getByLabelText(/説明/), "タスクの詳細");
    await user.type(screen.getByLabelText(/期限/), "2026-12-31");
    await user.click(screen.getByText("重要なタスクにする"));

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const data = onSubmit.mock.calls[0]![0];
    expect(data.title).toBe("重要タスク");
    expect(data.milestoneId).toBe(MILESTONE_ID);
    expect(data.priority).toBe("high");
    expect(data.deadline).toBe("2026-12-31");
  });

  it("タイトル未入力ではバリデーションエラーが出る", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole("button", { name: "作成" }));

    await waitFor(() => {
      expect(screen.getByText("タスク名を入力してください")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("編集モードで初期値が反映される", () => {
    renderModal({ task: EXISTING_TASK });

    expect(screen.getByLabelText(/タスク名/)).toHaveValue("既存タスク");
    expect(screen.getByLabelText(/説明/)).toHaveValue("説明");
    expect(screen.getByLabelText(/期限/)).toHaveValue("2026-06-01");
    expect(screen.getByRole("button", { name: "更新" })).toBeInTheDocument();
  });

  it("編集モードでステータスが表示される", () => {
    renderModal({ task: EXISTING_TASK });

    expect(screen.getByText("未着手")).toBeInTheDocument();
    expect(screen.getByText("進行中")).toBeInTheDocument();
    expect(screen.getByText("完了")).toBeInTheDocument();
  });

  it("編集モードで更新できる", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal({ task: EXISTING_TASK });

    const titleInput = screen.getByLabelText(/タスク名/);
    await user.clear(titleInput);
    await user.type(titleInput, "更新タスク");
    await user.click(screen.getByRole("button", { name: "更新" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]![0].title).toBe("更新タスク");
  });

  it("重要トグルをON/OFFできる", async () => {
    const user = userEvent.setup();
    renderModal();

    const toggle = screen.getByText("重要なタスクにする");

    // ON
    await user.click(toggle);
    await waitFor(() => {
      const knob = toggle.nextElementSibling!.querySelector("span")!;
      expect(knob.className).toContain("translate-x-6");
    });

    // OFF
    await user.click(toggle);
    await waitFor(() => {
      const knob = toggle.nextElementSibling!.querySelector("span")!;
      expect(knob.className).toContain("translate-x-1");
    });
  });

  it("milestoneFilter が設定されていると読み取り専用で表示される", () => {
    renderModal({ initialMilestoneId: MILESTONE_ID });

    // initialMilestoneId 指定時は Select ではなくテキスト表示
    expect(screen.getByText("MVP リリース")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /MVP リリース/ })).not.toBeInTheDocument();
  });
});
