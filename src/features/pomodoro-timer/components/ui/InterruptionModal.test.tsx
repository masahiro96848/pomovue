import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import { POMODORO_STATUS, PomodoroContext, initialState } from "../../context/PomodoroContext";

import type { PomodoroContextValue } from "../../context/PomodoroContext";

import { InterruptionModal } from "./InterruptionModal";

function createMockContext(overrides: Partial<PomodoroContextValue> = {}): PomodoroContextValue {
  return {
    state: { ...initialState, status: POMODORO_STATUS.IDLE, taskTitle: "テストタスク" },
    isPaused: false,
    showCompletionModal: false,
    isLiveCompletion: false,
    showInterruptionModal: true,
    interruptedMinutes: 10,
    todayPomodoroCount: 0,
    autoRecordedEntryId: null,
    startPomodoro: vi.fn(),
    pausePomodoro: vi.fn(),
    resumePomodoro: vi.fn(),
    stopPomodoro: vi.fn(),
    stopBreak: vi.fn(),
    updateFocusLevel: vi.fn(),
    dismissCompletionModal: vi.fn(),
    confirmInterruption: vi.fn().mockResolvedValue(undefined),
    dismissInterruptionModal: vi.fn(),
    onSessionComplete: vi.fn(() => () => {}),
    startBreak: vi.fn(),
    ...overrides,
  };
}

function renderModal(overrides: Partial<PomodoroContextValue> = {}) {
  const ctx = createMockContext(overrides);
  const result = render(
    <PomodoroContext.Provider value={ctx}>
      <InterruptionModal />
    </PomodoroContext.Provider>,
  );
  return { ...result, ctx };
}

describe("InterruptionModal", () => {
  it("showInterruptionModal が false の場合は何も表示しない", () => {
    const { container } = renderModal({ showInterruptionModal: false });
    expect(container.innerHTML).toBe("");
  });

  it("モーダルが表示され中断情報が見える", () => {
    renderModal();
    expect(screen.getByText("ポモドーロを中断しました")).toBeInTheDocument();
    expect(screen.getByText("10分 作業しました")).toBeInTheDocument();
  });

  it("5分以上の場合、記録トグルがデフォルトでオン", () => {
    renderModal({ interruptedMinutes: 10 });
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("5分未満の場合、記録トグルがデフォルトでオフ", () => {
    renderModal({ interruptedMinutes: 3 });
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("記録オフの場合、集中度・中断理由の選択肢が非表示", () => {
    renderModal({ interruptedMinutes: 3 });
    expect(screen.queryByText("集中度")).not.toBeInTheDocument();
    expect(screen.queryByText("中断理由")).not.toBeInTheDocument();
  });

  it("記録オンの場合、集中度・中断理由の選択肢が表示される", () => {
    renderModal({ interruptedMinutes: 10 });
    expect(screen.getByText("集中度")).toBeInTheDocument();
    expect(screen.getByText("中断理由")).toBeInTheDocument();
  });

  it("トグルを切り替えて記録セクションの表示/非表示を制御できる", async () => {
    const user = userEvent.setup();
    renderModal({ interruptedMinutes: 10 });

    // 初期状態: オン → 集中度が表示
    expect(screen.getByText("集中度")).toBeInTheDocument();

    // トグルをオフに
    await user.click(screen.getByRole("switch"));
    expect(screen.queryByText("集中度")).not.toBeInTheDocument();

    // トグルをオンに戻す
    await user.click(screen.getByRole("switch"));
    expect(screen.getByText("集中度")).toBeInTheDocument();
  });

  it("集中度ボタンを選択できる", async () => {
    const user = userEvent.setup();
    renderModal();

    const highButton = screen.getByText("高集中");
    await user.click(highButton);

    // 選択状態のスタイルが適用されていることを確認（border-primary クラス）
    expect(highButton.closest("button")).toHaveClass("border-primary");
  });

  it("中断理由を選択・解除できる（トグル動作）", async () => {
    const user = userEvent.setup();
    renderModal();

    const externalButton = screen.getByText("割り込み");

    // 選択
    await user.click(externalButton);
    expect(externalButton.closest("button")).toHaveClass("border-primary");

    // 同じボタンを再クリックで解除
    await user.click(externalButton);
    expect(externalButton.closest("button")).not.toHaveClass("border-primary");
  });

  it("「終了」ボタンで confirmInterruption が正しい引数で呼ばれる（記録オン）", async () => {
    const user = userEvent.setup();
    const { ctx } = renderModal({ interruptedMinutes: 10 });

    // 集中度: 高集中
    await user.click(screen.getByText("高集中"));
    // 中断理由: 自己中断
    await user.click(screen.getByText("自己中断"));
    // 終了ボタン
    await user.click(screen.getByText("終了"));

    expect(ctx.confirmInterruption).toHaveBeenCalledWith(true, "self", "high");
  });

  it("「終了」ボタンで confirmInterruption が正しい引数で呼ばれる（記録オフ）", async () => {
    const user = userEvent.setup();
    const { ctx } = renderModal({ interruptedMinutes: 3 });

    // 記録オフのまま終了
    await user.click(screen.getByText("終了"));

    expect(ctx.confirmInterruption).toHaveBeenCalledWith(false, null, "low");
  });

  it("backdrop クリックで dismissInterruptionModal が呼ばれる", async () => {
    const user = userEvent.setup();
    const { ctx } = renderModal();

    // backdrop 要素をクリック（最初の animate-in fade-in 要素）
    const backdrop = document.querySelector(".bg-black\\/50");
    if (backdrop) {
      await user.click(backdrop);
      expect(ctx.dismissInterruptionModal).toHaveBeenCalledOnce();
    }
  });

  it("デフォルトの集中度は '低集中'", () => {
    renderModal();
    const lowButton = screen.getByText("低集中");
    expect(lowButton.closest("button")).toHaveClass("border-primary");
  });
});
