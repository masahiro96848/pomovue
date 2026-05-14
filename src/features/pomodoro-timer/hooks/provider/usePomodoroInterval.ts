"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import { NOTIFICATION_CONFIG, NOTIFICATION_TYPE } from "../../constants/notification";
import { POMODORO_STATUS } from "../../context/PomodoroContext";

import type { NotificationType } from "../../constants/notification";
import type { PomodoroState } from "../../context/PomodoroContext";

// ────────────────────────────────────────
// usePomodoroInterval — 1秒ごとのカウントダウンとゼロ到達時の遷移処理
//
// タイマーの心臓部。setInterval(1000ms) で timeRemaining をデクリメントし、
// ゼロ到達時にステータスに応じた完了処理を実行する。
//
// 処理フロー:
//   1. setInterval 内で setState(decrementTime) を毎秒実行
//   2. setState updater 内でゼロ到達を検知 → pendingZeroRef にフラグを立てる
//      （setState updater 内で副作用を実行しないため、フラグで外に伝える）
//   3. setInterval のコールバック後半で pendingZeroRef を確認し、
//      handleTimerZeroReached() で通知・自動記録・モーダル表示を実行
//
// ゼロ到達時の分岐:
//   - WORKING → onWorkingComplete: 完了モーダル表示 + 通知 + TimeEntry 自動記録
//   - BREAK   → onBreakComplete: 通知 + toast + IDLE へ遷移
//
// 重複防止の仕組み:
//   - タブ間ロック（localStorage）で通知・自動記録の重複を防止
//     → acquireNotificationLock / acquireAutoRecordLock
//   - notificationFiredRef / autoRecordFiredRef でタブ内の重複も防止
//
// ハイドレーション復元時の特殊処理:
//   - ブラウザ再読み込み時にすでに timeRemaining=0 の場合は「復元ゼロ」として扱い、
//     通知・自動記録をスキップし、完了モーダルのみ表示する
//     → isRestoredZeroRef で復元ゼロかリアルタイムゼロかを区別
// ────────────────────────────────────────

const NOTIFICATION_LOCK_KEY = "pomovue:notification:lock";
const NOTIFICATION_LOCK_TTL = 3000;

const AUTO_RECORD_LOCK_KEY = "pomovue:auto-record:lock";
const AUTO_RECORD_LOCK_TTL = 5000;

/**
 * タブ間で通知の重複を防ぐロック。
 * 最初に呼んだタブが true を返し、他のタブは false を返す。
 */
const acquireNotificationLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(NOTIFICATION_LOCK_KEY);
  if (last && now - Number(last) < NOTIFICATION_LOCK_TTL) return false;
  localStorage.setItem(NOTIFICATION_LOCK_KEY, String(now));
  return true;
};

/**
 * タブ間で自動記録の重複を防ぐロック。
 * 最初に呼んだタブが true を返し、他のタブは false を返す。
 */
const acquireAutoRecordLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
  if (last && now - Number(last) < AUTO_RECORD_LOCK_TTL) return false;
  localStorage.setItem(AUTO_RECORD_LOCK_KEY, String(now));
  return true;
};

type UsePomodoroIntervalParams = {
  state: PomodoroState;
  isPaused: boolean;
  isHydrated: boolean;
  showCompletionModal: boolean;
  fireNotification: (type: NotificationType) => void;
  autoRecord: (taskId: string, sessionCount: number) => Promise<void>;
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>;
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLiveCompletion: React.Dispatch<React.SetStateAction<boolean>>;
  onVisibilityZeroRef: React.RefObject<
    ((status: string, taskId: string | null, sessionCount: number) => void) | null
  >;
};

// ── 純粋関数: タイマーの状態判定・更新 ──

// タイマーが動作していない状態かを判定する
// startedAt が null = 一時停止中で開始時刻が未設定
const isTimerInactive = (state: PomodoroState, isPaused: boolean): boolean =>
  state.status === POMODORO_STATUS.IDLE || isPaused || !state.startedAt;

// timeRemaining を1秒デクリメントする純粋関数（setState updater で使用）
const decrementTime = (prev: PomodoroState): PomodoroState => {
  if (prev.status === POMODORO_STATUS.IDLE) return prev;
  const next = prev.timeRemaining <= 1 ? 0 : prev.timeRemaining - 1;
  return { ...prev, timeRemaining: next };
};

// 前回と今回の状態を比較し、ゼロに到達した瞬間かを判定する
const hasTimerReachedZero = (prev: PomodoroState, next: PomodoroState): boolean =>
  next.timeRemaining === 0 && prev.timeRemaining > 0;

export const usePomodoroInterval = ({
  state,
  isPaused,
  isHydrated,
  showCompletionModal,
  fireNotification,
  autoRecord,
  setState,
  setShowCompletionModal,
  setIsLiveCompletion,
  onVisibilityZeroRef,
}: UsePomodoroIntervalParams): { clearTimer: () => void } => {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingZeroRef = useRef(false);
  const notificationFiredRef = useRef<boolean>(false);
  const autoRecordFiredRef = useRef<boolean>(false);
  const isRestoredZeroRef = useRef<boolean>(false);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // stale closure 回避: setInterval 内から常に最新の関数を参照するため
  const fireNotificationRef = useRef(fireNotification);
  useEffect(() => {
    fireNotificationRef.current = fireNotification;
  });

  const autoRecordRef = useRef(autoRecord);
  useEffect(() => {
    autoRecordRef.current = autoRecord;
  });

  // pause 中や復元直後でも timeRemaining=0 なら完了モーダルを確実に表示する
  useEffect(() => {
    const isWorkingAndTimerExpired =
      state.status === POMODORO_STATUS.WORKING && state.timeRemaining === 0;
    const canShowCompletionModal = isWorkingAndTimerExpired && !showCompletionModal && isHydrated;

    // 通知タップ経由（pomodoroEntryId あり）の場合は usePomodoroRecovery がモーダルを表示する
    const hasRecoveryParam = new URLSearchParams(window.location.search).has("pomodoroEntryId");
    if (canShowCompletionModal && !hasRecoveryParam) {
      setShowCompletionModal(true);
    }
  }, [state.status, state.timeRemaining, showCompletionModal, isHydrated, setShowCompletionModal]);

  // ── 通知を1回だけ発火する ──
  // 復元ゼロ・発火済み・他タブがロック取得済みの場合はスキップ
  const notifyOnceIfEligible = (isRestored: boolean, type: NotificationType): boolean => {
    if (isRestored) return false;
    if (notificationFiredRef.current) return false;
    if (!acquireNotificationLock()) return false;

    notificationFiredRef.current = true;
    fireNotificationRef.current(type);
    return true;
  };

  // ── セッションの自動記録（TimeEntry 作成）──
  // タスク未設定・記録済み・他タブがロック取得済みの場合はスキップ
  const recordSessionIfEligible = (taskId: string | null, sessionCount: number): void => {
    if (!taskId) return;
    if (autoRecordFiredRef.current) return;
    if (!acquireAutoRecordLock()) return;

    autoRecordFiredRef.current = true;
    autoRecordRef.current(taskId, sessionCount).catch(() => {
      toast.error("作業記録の保存に失敗しました。ページをリロードしてください。");
    });
  };

  // ── 作業完了時の処理 ──
  // 完了モーダル表示 → 通知発火 → セッション自動記録 の順で実行
  // スケジュールは削除しない — Edge Function が TimeEntry 作成を保証するため残す
  const onWorkingComplete = (
    taskId: string | null,
    sessionCount: number,
    isRestored: boolean,
  ): void => {
    setShowCompletionModal(true);
    setIsLiveCompletion(!isRestored);
    notifyOnceIfEligible(isRestored, NOTIFICATION_TYPE.WORKING_COMPLETE);
    recordSessionIfEligible(taskId, sessionCount);
  };

  // ── 休憩完了時の処理 ──
  // 通知発火 → toast 表示 → IDLE へ遷移
  const onBreakComplete = (isRestored: boolean): void => {
    if (notifyOnceIfEligible(isRestored, NOTIFICATION_TYPE.BREAK_COMPLETE)) {
      toast.info(NOTIFICATION_CONFIG[NOTIFICATION_TYPE.BREAK_COMPLETE].body);
    }

    setState((prev) => ({
      ...prev,
      status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
      timeRemaining: 0,
      totalDuration: 0,
      startedAt: null,
    }));
  };

  // ── ゼロ到達時のディスパッチ ──
  // ステータスに応じて作業完了 or 休憩完了の処理を振り分ける
  const handleTimerZeroReached = useCallback(
    (status: string, taskId: string | null, sessionCount: number, isRestored: boolean) => {
      if (status === POMODORO_STATUS.WORKING) {
        onWorkingComplete(taskId, sessionCount, isRestored);
        return;
      }
      if (status === POMODORO_STATUS.BREAK) {
        onBreakComplete(isRestored);
        return;
      }
    },
    [setState, setShowCompletionModal, setIsLiveCompletion],
  );

  // ── タブ復帰時のゼロ到達コールバックを登録 ──
  // usePomodoroHydration の visibilitychange でゼロに到達した場合に呼ばれる
  useEffect(() => {
    onVisibilityZeroRef.current = (status: string, taskId: string | null, sessionCount: number) => {
      // タブ復帰時は FCM Push で通知済みの可能性が高いため isRestored=true で通知をスキップ
      // 自動記録は isRestored に依存しないため正常に実行される
      handleTimerZeroReached(status, taskId, sessionCount, true);
    };
    return () => {
      onVisibilityZeroRef.current = null;
    };
  }, [onVisibilityZeroRef, handleTimerZeroReached]);

  // ── メインのインターバル処理 ──
  // タイマーが動作中のとき、1秒ごとにカウントダウンを実行する
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (isTimerInactive(state, isPaused)) return;

    // 新しいセッション開始時（残り時間 > 0）にガード ref をリセット
    if (state.timeRemaining > 0) {
      notificationFiredRef.current = false;
      autoRecordFiredRef.current = false;
    }

    // 復元時にすでにタイマーが0の場合は、インターバルを開始せずに即座に完了処理を実行する。
    // モバイルではインターバルの1秒待ちの間にタブが中断・破棄される可能性があるため、
    // 復元ゼロは即座に処理して自動記録の確実性を高める。
    // isHydrated=false の場合はハイドレーション完了を待つ（初回レンダリング時の誤発火防止）
    if (state.timeRemaining === 0) {
      if (isHydrated) {
        handleTimerZeroReached(state.status, state.taskId, state.sessionCount, true);
      }
      return;
    }

    // setState updater 内からゼロ到達時の値を外に伝えるためのスナップショット
    const snapshotRef = {
      status: state.status,
      taskId: state.taskId,
      sessionCount: state.sessionCount,
    };

    intervalRef.current = setInterval(() => {
      // 1. カウントダウン（純粋な状態更新のみ）
      setState((prev) => {
        const next = decrementTime(prev);
        if (hasTimerReachedZero(prev, next)) {
          pendingZeroRef.current = true;
          // ゼロ到達時の最新値をスナップショットに保存
          snapshotRef.status = prev.status;
          snapshotRef.taskId = prev.taskId;
          snapshotRef.sessionCount = prev.sessionCount;
        }
        return next;
      });

      // 2. ゼロ到達時の副作用を setState の外で実行
      if (!pendingZeroRef.current) return;

      const isRestored = isRestoredZeroRef.current;
      pendingZeroRef.current = false;
      isRestoredZeroRef.current = false;

      handleTimerZeroReached(
        snapshotRef.status,
        snapshotRef.taskId,
        snapshotRef.sessionCount,
        isRestored,
      );
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [
    state.status,
    state.startedAt,
    state.taskId,
    state.sessionCount,
    isPaused,
    isHydrated,
    setState,
    handleTimerZeroReached,
  ]);

  return { clearTimer };
};
