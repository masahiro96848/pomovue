import { act, fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { POMODORO_STATUS, PomodoroContext, initialState } from "../../context/PomodoroContext";

import type { PomodoroContextValue } from "../../context/PomodoroContext";

import { PomodoroCompletionModal } from "./PomodoroCompletionModal";

// canvas-confetti をモック（DOM 環境では canvas 不要）
vi.mock("canvas-confetti", () => ({ default: vi.fn() }));

function createMockContext(overrides: Partial<PomodoroContextValue> = {}): PomodoroContextValue {
  return {
    state: { ...initialState, status: POMODORO_STATUS.IDLE, taskTitle: "テストタスク" },
    isPaused: false,
    showCompletionModal: true,
    isLiveCompletion: true,
    showInterruptionModal: false,
    interruptedMinutes: 0,
    todayPomodoroCount: 3,
    autoRecordedEntryId: "entry-1",
    startPomodoro: vi.fn(),
    pausePomodoro: vi.fn(),
    resumePomodoro: vi.fn(),
    stopPomodoro: vi.fn(),
    stopBreak: vi.fn(),
    updateFocusLevel: vi.fn(),
    dismissCompletionModal: vi.fn(),
    confirmInterruption: vi.fn(),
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
      <PomodoroCompletionModal />
    </PomodoroContext.Provider>,
  );
  return { ...result, ctx };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PomodoroCompletionModal", () => {
  it("showCompletionModal が false の場合は何も表示しない", () => {
    const { container } = renderModal({ showCompletionModal: false });
    expect(container.innerHTML).toBe("");
  });

  it("モーダルが表示されタスク名が見える", () => {
    renderModal();
    expect(screen.getByText("ポモドーロ完了!")).toBeInTheDocument();
    expect(screen.getByText("テストタスク")).toBeInTheDocument();
  });

  it("今日のポモドーロ数が表示される", () => {
    renderModal({ todayPomodoroCount: 5 });
    expect(screen.getByText(/5 個目/)).toBeInTheDocument();
  });

  it("連続セッション数が2以上の場合、連続数が表示される", () => {
    renderModal({
      state: {
        ...initialState,
        taskTitle: "テストタスク",
        sessionCount: 3,
      },
    });
    expect(screen.getByText(/3連続/)).toBeInTheDocument();
  });

  it("集中度ボタンをクリックすると updateFocusLevel が呼ばれ次のステップに進む", () => {
    const { ctx } = renderModal();

    act(() => {
      fireEvent.click(screen.getByText("高集中"));
    });

    expect(ctx.updateFocusLevel).toHaveBeenCalledWith("high", "entry-1");
    expect(screen.getByText("閉じる")).toBeInTheDocument();
    expect(screen.getByText("休憩する")).toBeInTheDocument();
  });

  it("「閉じる」ボタンで dismissCompletionModal が呼ばれる", () => {
    const { ctx } = renderModal();

    // まず集中度を選択して次のステップへ
    act(() => {
      fireEvent.click(screen.getByText("普通"));
    });

    act(() => {
      fireEvent.click(screen.getByText("閉じる"));
    });

    expect(ctx.dismissCompletionModal).toHaveBeenCalledOnce();
  });

  it("「休憩する」ボタンで startBreak と dismissCompletionModal が呼ばれる", () => {
    const { ctx } = renderModal();

    act(() => {
      fireEvent.click(screen.getByText("低集中"));
    });

    act(() => {
      fireEvent.click(screen.getByText("休憩する"));
    });

    expect(ctx.dismissCompletionModal).toHaveBeenCalledOnce();
    expect(ctx.startBreak).toHaveBeenCalledOnce();
  });

  it("カウントダウンが 0 になると自動で次のステップに進む", () => {
    renderModal();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText("閉じる")).toBeInTheDocument();
  });
});
