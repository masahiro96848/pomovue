/* eslint-disable @typescript-eslint/no-explicit-any */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { PomodoroState } from "../../context/PomodoroContext";

import { useWakeLock } from "./useWakeLock";

// ────────────────────────────────────────
// ヘルパー
// ────────────────────────────────────────

const createState = (overrides: Partial<PomodoroState> = {}): PomodoroState => ({
  status: POMODORO_STATUS.IDLE,
  taskId: null,
  taskTitle: "",
  goalId: null,
  goalColor: null,
  timeRemaining: 1500,
  totalDuration: 1500,
  sessionCount: 0,
  startedAt: null,
  ...overrides,
});

// ────────────────────────────────────────
// モック
// ────────────────────────────────────────

let mockRelease: ReturnType<typeof vi.fn>;
let mockSentinel: {
  released: boolean;
  release: any;
  addEventListener: any;
  removeEventListener: any;
};
let mockRequest: ReturnType<typeof vi.fn>;

const setupWakeLockMock = (): void => {
  mockRelease = vi.fn().mockResolvedValue(undefined);
  mockSentinel = {
    released: false,
    release: mockRelease,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  mockRequest = vi.fn().mockResolvedValue(mockSentinel);

  Object.defineProperty(navigator, "wakeLock", {
    value: { request: mockRequest },
    writable: true,
    configurable: true,
  });
};

const removeWakeLockMock = (): void => {
  Object.defineProperty(navigator, "wakeLock", {
    value: undefined,
    writable: true,
    configurable: true,
  });
};

// ────────────────────────────────────────
// テスト
// ────────────────────────────────────────

describe("useWakeLock", () => {
  beforeEach(() => {
    setupWakeLockMock();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // 1. requestWakeLock で navigator.wakeLock.request("screen") が呼ばれる
  it("requestWakeLock を呼ぶと navigator.wakeLock.request('screen') が呼ばれる", async () => {
    const { result } = renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    await act(async () => {
      await result.current.requestWakeLock();
    });

    expect(mockRequest).toHaveBeenCalledWith("screen");
  });

  // 2. 既に取得済みの場合は再取得しない
  it("既に取得済み（released === false）の場合は再取得しない", async () => {
    const { result } = renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    await act(async () => {
      await result.current.requestWakeLock();
    });

    mockRequest.mockClear();

    await act(async () => {
      await result.current.requestWakeLock();
    });

    expect(mockRequest).not.toHaveBeenCalled();
  });

  // 3. releaseWakeLock で WakeLockSentinel.release() が呼ばれる
  it("releaseWakeLock で WakeLockSentinel.release() が呼ばれる", async () => {
    const { result } = renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    await act(async () => {
      await result.current.requestWakeLock();
    });

    await act(async () => {
      await result.current.releaseWakeLock();
    });

    expect(mockRelease).toHaveBeenCalledOnce();
  });

  // 4. 既に解放済みの場合は release を呼ばない
  it("既に解放済み（released === true）の場合は release を呼ばない", async () => {
    const { result } = renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    await act(async () => {
      await result.current.requestWakeLock();
    });

    mockSentinel.released = true;

    await act(async () => {
      await result.current.releaseWakeLock();
    });

    expect(mockRelease).not.toHaveBeenCalled();
  });

  // 5. Wake Lock API 未対応ブラウザでは何もしない
  it("Wake Lock API 未対応ブラウザでは何もしない", async () => {
    removeWakeLockMock();

    const { result } = renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    await act(async () => {
      await result.current.requestWakeLock();
    });

    // エラーが発生しないことを確認（mockRequest は未定義なので呼ばれない）
    expect(true).toBe(true);

    // 後続テストのためにモックを復元
    setupWakeLockMock();
  });

  // 6. visibilitychange でタブ復帰時に再取得される
  it("visibilitychange でタブ復帰時に requestWakeLock が呼ばれる", async () => {
    renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    mockRequest.mockClear();

    await act(async () => {
      Object.defineProperty(document, "visibilityState", {
        value: "visible",
        writable: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(mockRequest).toHaveBeenCalledWith("screen");
  });

  // 7. IDLE 状態または一時停止中は visibilitychange リスナーが登録されない
  it("IDLE 状態では visibilitychange リスナーが登録されない", async () => {
    const addEventListenerSpy = vi.spyOn(document, "addEventListener");

    renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.IDLE }), isPaused: false }),
    );

    const visibilityChangeCalls = addEventListenerSpy.mock.calls.filter(
      (call) => call[0] === "visibilitychange",
    );
    expect(visibilityChangeCalls).toHaveLength(0);

    addEventListenerSpy.mockRestore();
  });

  it("一時停止中は visibilitychange リスナーが登録されない", async () => {
    const addEventListenerSpy = vi.spyOn(document, "addEventListener");

    renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: true }),
    );

    const visibilityChangeCalls = addEventListenerSpy.mock.calls.filter(
      (call) => call[0] === "visibilitychange",
    );
    expect(visibilityChangeCalls).toHaveLength(0);

    addEventListenerSpy.mockRestore();
  });

  // 8. アンマウント時に WakeLock が解放される
  it("アンマウント時に WakeLock が解放される", async () => {
    const { result, unmount } = renderHook(() =>
      useWakeLock({ state: createState({ status: POMODORO_STATUS.WORKING }), isPaused: false }),
    );

    await act(async () => {
      await result.current.requestWakeLock();
    });

    unmount();

    expect(mockRelease).toHaveBeenCalled();
  });
});
