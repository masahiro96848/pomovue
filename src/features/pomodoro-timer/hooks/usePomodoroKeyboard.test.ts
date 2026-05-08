import { act, renderHook } from "@testing-library/react";

import { POMODORO_STATUS } from "../context/PomodoroContext";

import type { Status } from "../context/PomodoroContext";

import { usePomodoroKeyboard } from "./usePomodoroKeyboard";

// usePomodoro をモック
const mockContext = {
  state: { status: POMODORO_STATUS.IDLE as Status },
  isPaused: false,
  pausePomodoro: vi.fn(),
  resumePomodoro: vi.fn(),
  stopPomodoro: vi.fn(),
};

vi.mock("./usePomodoro", () => ({
  usePomodoro: () => mockContext,
}));

// ─── テスト用ヘルパー ───

const pressKey = (key: string, target?: HTMLElement) => {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
  });

  // target が指定されていれば、その要素から発火して document まで伝播させる
  (target ?? document).dispatchEvent(event);
};

beforeEach(() => {
  vi.clearAllMocks();
  mockContext.state = { status: POMODORO_STATUS.IDLE };
  mockContext.isPaused = false;
});

/**
 * 正常系
 */

describe("usePomodoroKeyboard", () => {
  describe("スペースキー（一時停止/再開）", () => {
    it("WORKING 中にスペースキーで一時停止する", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };
      mockContext.isPaused = false;

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey(" ");
      });

      expect(mockContext.pausePomodoro).toHaveBeenCalledOnce();
      expect(mockContext.resumePomodoro).not.toHaveBeenCalled();
    });

    it("一時停止中にスペースキーで再開する", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };
      mockContext.isPaused = true;

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey(" ");
      });

      expect(mockContext.resumePomodoro).toHaveBeenCalledOnce();
      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();
    });

    it("IDLE 中にスペースキーを押しても何も起こらない", () => {
      mockContext.state = { status: POMODORO_STATUS.IDLE };

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey(" ");
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();
      expect(mockContext.resumePomodoro).not.toHaveBeenCalled();
    });

    it("BREAK 中にスペースキーを押しても何も起こらない", () => {
      mockContext.state = { status: POMODORO_STATUS.BREAK };

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey(" ");
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();
      expect(mockContext.resumePomodoro).not.toHaveBeenCalled();
    });
  });

  describe("Escape キー（中断）", () => {
    it("WORKING 中に Escape で中断する", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey("Escape");
      });

      expect(mockContext.stopPomodoro).toHaveBeenCalledOnce();
    });

    it("BREAK 中に Escape で中断する", () => {
      mockContext.state = { status: POMODORO_STATUS.BREAK };

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey("Escape");
      });

      expect(mockContext.stopPomodoro).toHaveBeenCalledOnce();
    });
  });

  /**
   * 異常系
   */

  describe("異常系", () => {
    it("IDLE 中に Escape を押しても stopPomodoro が呼ばれない", () => {
      mockContext.state = { status: POMODORO_STATUS.IDLE };

      renderHook(() => usePomodoroKeyboard());

      act(() => {
        pressKey("Escape");
      });

      expect(mockContext.stopPomodoro).not.toHaveBeenCalled();
    });

    it("INPUT 要素にフォーカス中はキーイベントが無視される", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };

      renderHook(() => usePomodoroKeyboard());

      const input = document.createElement("input");
      document.body.appendChild(input);

      act(() => {
        pressKey(" ", input);
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();

      document.body.removeChild(input);
    });

    it("TEXTAREA 要素にフォーカス中はキーイベントが無視される", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };

      renderHook(() => usePomodoroKeyboard());

      const textarea = document.createElement("textarea");
      document.body.appendChild(textarea);

      act(() => {
        pressKey(" ", textarea);
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();

      document.body.removeChild(textarea);
    });

    it("SELECT 要素にフォーカス中はキーイベントが無視される", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };

      renderHook(() => usePomodoroKeyboard());

      const select = document.createElement("select");
      document.body.appendChild(select);

      act(() => {
        pressKey(" ", select);
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();

      document.body.removeChild(select);
    });

    it("contentEditable 要素にフォーカス中はキーイベントが無視される", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };

      renderHook(() => usePomodoroKeyboard());

      const div = document.createElement("div");
      document.body.appendChild(div);
      // jsdom は isContentEditable をサポートしていないため手動で定義
      Object.defineProperty(div, "isContentEditable", { value: true });

      act(() => {
        pressKey(" ", div);
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();

      document.body.removeChild(div);
    });
  });

  describe("クリーンアップ", () => {
    it("unmount 後はキーイベントに反応しない", () => {
      mockContext.state = { status: POMODORO_STATUS.WORKING };

      const { unmount } = renderHook(() => usePomodoroKeyboard());

      unmount();

      act(() => {
        pressKey(" ");
      });

      expect(mockContext.pausePomodoro).not.toHaveBeenCalled();
    });
  });
});
