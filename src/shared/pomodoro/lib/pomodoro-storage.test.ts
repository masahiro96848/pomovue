import { vi } from "vitest";

import { POMODORO_STATUS } from "../context/PomodoroContext";

import type { PomodoroState } from "../context/PomodoroContext";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import {
  STORAGE_KEY,
  getActivePomodoroGoalId,
  getActivePomodoroTaskId,
  loadState,
  recalculateTimeRemaining,
  saveState,
} from "./pomodoro-storage";

const workingState: PomodoroState = {
  status: POMODORO_STATUS.WORKING,
  taskId: "task-123",
  taskTitle: "テストタスク",
  goalId: "goal-456",
  goalColor: "#ff0000",
  timeRemaining: 1500,
  totalDuration: 1500,
  sessionCount: 1,
  startedAt: null,
};

const idleState: PomodoroState = {
  status: POMODORO_STATUS.IDLE,
  taskId: null,
  taskTitle: "",
  goalId: null,
  goalColor: null,
  timeRemaining: 0,
  totalDuration: 0,
  sessionCount: 0,
  startedAt: null,
};

describe("loadState", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("保存データがない場合 null を返す", () => {
    expect(loadState()).toBeNull();
  });

  it("保存済み JSON をパースして返す", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workingState));
    const result = loadState();
    expect(result).toEqual(workingState);
  });

  it("破損した JSON の場合 null を返しデータを削除する", async () => {
    const { toast } = await import("sonner");
    localStorage.setItem(STORAGE_KEY, "invalid-json{{{");
    const result = loadState();
    expect(result).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(toast.error).toHaveBeenCalled();
  });
});

describe("saveState", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("idle 以外の状態を localStorage に保存する", () => {
    saveState(workingState);
    const stored = localStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!)).toEqual(workingState);
  });

  it("idle 状態のとき localStorage から削除する", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workingState));
    saveState(idleState);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("break 状態を保存する", () => {
    const breakState: PomodoroState = { ...workingState, status: POMODORO_STATUS.BREAK };
    saveState(breakState);
    const stored = localStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!).status).toBe(POMODORO_STATUS.BREAK);
  });
});

describe("getActivePomodoroTaskId", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("アクティブな状態のとき taskId を返す", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workingState));
    expect(getActivePomodoroTaskId()).toBe("task-123");
  });

  it("保存データがない場合 null を返す", () => {
    expect(getActivePomodoroTaskId()).toBeNull();
  });

  it("idle 状態のとき null を返す", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(idleState));
    expect(getActivePomodoroTaskId()).toBeNull();
  });
});

describe("getActivePomodoroGoalId", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("アクティブな状態のとき goalId を返す", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workingState));
    expect(getActivePomodoroGoalId()).toBe("goal-456");
  });

  it("保存データがない場合 null を返す", () => {
    expect(getActivePomodoroGoalId()).toBeNull();
  });

  it("idle 状態のとき null を返す", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(idleState));
    expect(getActivePomodoroGoalId()).toBeNull();
  });
});

describe("recalculateTimeRemaining", () => {
  it("startedAt がない場合 timeRemaining をそのまま返す", () => {
    const state: PomodoroState = { ...workingState, startedAt: null, timeRemaining: 1500 };
    expect(recalculateTimeRemaining(state)).toBe(1500);
  });

  it("startedAt がある場合に経過時間を差し引いて返す", () => {
    const now = Date.now();
    const startedAt = new Date(now - 60_000).toISOString(); // 60秒前に開始
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 1500,
      timeRemaining: 1500,
    };
    const result = recalculateTimeRemaining(state);
    expect(result).toBeCloseTo(1440, -1); // 1500 - 60 = 1440
  });

  it("経過時間が totalDuration を超えた場合 0 を返す", () => {
    const now = Date.now();
    const startedAt = new Date(now - 2000_000).toISOString(); // 大幅に超過
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 1500,
      timeRemaining: 1500,
    };
    expect(recalculateTimeRemaining(state)).toBe(0);
  });

  it("startedAt が正確に現在の場合 totalDuration をそのまま返す", () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    const startedAt = new Date(now).toISOString();
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 1500,
      timeRemaining: 1500,
    };
    expect(recalculateTimeRemaining(state)).toBe(1500);
    vi.restoreAllMocks();
  });

  it("elapsed が totalDuration と一致する場合 0 を返す", () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    const startedAt = new Date(now - 1500 * 1000).toISOString();
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 1500,
      timeRemaining: 1500,
    };
    expect(recalculateTimeRemaining(state)).toBe(0);
    vi.restoreAllMocks();
  });

  it("totalDuration が 0 の場合 0 を返す", () => {
    const now = Date.now();
    const startedAt = new Date(now - 10_000).toISOString();
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 0,
      timeRemaining: 0,
    };
    expect(recalculateTimeRemaining(state)).toBe(0);
  });

  it("ミリ秒の端数が Math.floor で切り捨てられる", () => {
    const now = Date.now();
    // 60.999秒前 → Math.floor で 60 秒 → 1500 - 60 = 1440
    vi.spyOn(Date, "now").mockReturnValue(now);
    const startedAt = new Date(now - 60_999).toISOString();
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 1500,
      timeRemaining: 1500,
    };
    expect(recalculateTimeRemaining(state)).toBe(1440);
    vi.restoreAllMocks();
  });

  it("startedAt が未来の日時の場合 totalDuration より大きい値を返す", () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    const startedAt = new Date(now + 10_000).toISOString(); // 10秒後
    const state: PomodoroState = {
      ...workingState,
      startedAt,
      totalDuration: 1500,
      timeRemaining: 1500,
    };
    // elapsed = Math.floor((now - (now + 10000)) / 1000) = -10
    // totalDuration - elapsed = 1500 - (-10) = 1510
    expect(recalculateTimeRemaining(state)).toBe(1510);
    vi.restoreAllMocks();
  });
});

describe("loadState — エッジケース", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("localStorage に空文字列が保存されている場合 null を返す", () => {
    localStorage.setItem(STORAGE_KEY, "");
    const result = loadState();
    // 空文字は falsy なので !stored で早期リターン（catch には入らない）
    expect(result).toBeNull();
  });
});

describe("getActivePomodoroTaskId — エッジケース", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("BREAK 状態のとき taskId を返す", () => {
    const breakState: PomodoroState = {
      ...workingState,
      status: POMODORO_STATUS.BREAK,
      taskId: "task-break",
      timeRemaining: 300,
      totalDuration: 300,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(breakState));
    expect(getActivePomodoroTaskId()).toBe("task-break");
  });

  it("WORKING 状態で taskId が null の場合 null を返す", () => {
    const noTaskState: PomodoroState = {
      ...workingState,
      taskId: null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(noTaskState));
    expect(getActivePomodoroTaskId()).toBeNull();
  });
});

describe("getActivePomodoroGoalId — エッジケース", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("BREAK 状態のとき goalId を返す", () => {
    const breakState: PomodoroState = {
      ...workingState,
      status: POMODORO_STATUS.BREAK,
      goalId: "goal-break",
      timeRemaining: 300,
      totalDuration: 300,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(breakState));
    expect(getActivePomodoroGoalId()).toBe("goal-break");
  });

  it("WORKING 状態で goalId が null の場合 null を返す", () => {
    const noGoalState: PomodoroState = {
      ...workingState,
      goalId: null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(noGoalState));
    expect(getActivePomodoroGoalId()).toBeNull();
  });
});
