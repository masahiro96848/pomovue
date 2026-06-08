import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { insightKeys } from "@/components/pages/insights/shared/queryKeys";
import { reviewKeys } from "@/components/pages/review/shared/queryKeys";
import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { createTimeEntry } from "../api/timeEntries";
import { fetchTodayPomodoroStats } from "../api/todayStats";
import { SHORT_BREAK_MINUTES, WORK_MINUTES } from "../constants/pomodoro-settings";
import { usePomodoroHydration } from "../hooks/provider/usePomodoroHydration";
import { usePomodoroInterval } from "../hooks/provider/usePomodoroInterval";
import { usePomodoroNotification } from "../hooks/provider/usePomodoroNotification";
import { usePomodoroRecovery } from "../hooks/provider/usePomodoroRecovery";
import { usePomodoroSchedule } from "../hooks/provider/usePomodoroSchedule";
import { usePomodoroSession } from "../hooks/provider/usePomodoroSession";
import { useWakeLock } from "../hooks/provider/useWakeLock";

import { initialState, POMODORO_STATUS, PomodoroContext } from "./PomodoroContext";

import type { components } from "@external/api-client/generated/types";

import type { InterruptionReason, PomodoroState, PomodoroTask } from "./PomodoroContext";

type FocusLevel = components["schemas"]["FocusLevel"];

// ────────────────────────────────────────
// PomodoroProvider — ポモドーロタイマーのライフサイクル全体を管理する Context Provider
//
// タイマーの状態管理と操作関数を Context 経由で子コンポーネントに提供する。
// 実際の処理は各 Provider Hook に委譲し、この Provider は統合・組み立てを担当する。
//
// ライフサイクル:
//   開始(startPomodoro) → 一時停止(pausePomodoro) / 再開(resumePomodoro)
//   → 25分経過で自動記録(autoRecord) + 完了モーダル表示
//   → 休憩開始(startBreak) → 休憩終了(stopBreak)
//   → 中断(stopPomodoro) → 中断確認モーダル(confirmInterruption)
//
// 委譲先の Provider Hook:
//   - usePomodoroSession:      セッション完了時の TimeEntry 記録・集中度更新
//   - usePomodoroNotification:  デスクトップ通知・サウンド通知の発火
//   - usePomodoroHydration:     localStorage 永続化・復元・タブ間同期
//   - useWakeLock:              画面スリープ防止（Screen Wake Lock API）
//   - usePomodoroInterval:      1秒カウントダウン・ゼロ到達時の完了処理
//   - usePomodoroSchedule:      バックグラウンド Push 用スケジュールの作成・削除
// ────────────────────────────────────────

const WORK_DURATION = WORK_MINUTES * 60;
const SHORT_BREAK_DURATION = SHORT_BREAK_MINUTES * 60;

export const PomodoroProvider = ({ children }: { children: React.ReactNode }) => {
  // ── State: タイマーの状態・UI表示制御 ──
  const [state, setState] = useState<PomodoroState>(initialState);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showCompletionModal, setShowCompletionModal] = useState<boolean>(false);
  const [isLiveCompletion, setIsLiveCompletion] = useState<boolean>(false);
  const [showInterruptionModal, setShowInterruptionModal] = useState<boolean>(false);
  const [interruptedMinutes, setInterruptedMinutes] = useState<number>(0);
  const [todayPomodoroCount, setTodayPomodoroCount] = useState<number>(0);
  const [autoRecordedEntryId, setAutoRecordedEntryId] = useState<string | null>(null);

  const queryClient = useQueryClient();

  // ── マウント時にAPIから今日のポモドーロ完了数を取得 ──
  useEffect(() => {
    fetchTodayPomodoroStats().then((stats) => {
      setTodayPomodoroCount(stats.completedCount);
    });
  }, []);

  // ── Refs: セッション完了コールバック・中断時の一時データ ──
  const sessionCompleteListenersRef = useRef<Set<() => void>>(new Set());
  const interruptionStateRef = useRef<{
    taskId: string;
    startedAt: string;
    durationMinutes: number;
  } | null>(null);

  // ── タブ復帰時のゼロ到達コールバック ref ──
  // Hydration → Interval 間でコールバックを橋渡しする
  const onVisibilityZeroRef = useRef<
    ((status: string, taskId: string | null, sessionCount: number) => void) | null
  >(null);

  // ── Provider Hook の初期化 ──
  const { sessionStartRef, autoRecord, updateFocusLevel, resetAutoRecordRef } = usePomodoroSession({
    setState,
    setTodayPomodoroCount,
    setAutoRecordedEntryId,
    onSessionCompleteListeners: sessionCompleteListenersRef,
  });

  const { fireNotification } = usePomodoroNotification();

  const { scheduleSessionEnd, clearSchedule } = usePomodoroSchedule();

  const { isHydrated } = usePomodoroHydration({
    state,
    isPaused,
    setState,
    setIsPaused,
    setShowCompletionModal,
    onVisibilityZeroRef,
  });

  const { requestWakeLock, releaseWakeLock } = useWakeLock({ state, isPaused });

  const { clearTimer } = usePomodoroInterval({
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
  });

  usePomodoroRecovery({
    sessionStartRef,
    setShowCompletionModal,
    setAutoRecordedEntryId,
    setTodayPomodoroCount,
    onSessionCompleteListeners: sessionCompleteListenersRef,
  });

  const resetTimer = useCallback(() => {
    clearTimer();
    releaseWakeLock();
    clearSchedule();
    setState(initialState);
    setIsPaused(false);
    setShowCompletionModal(false);
    setAutoRecordedEntryId(null);
    sessionStartRef.current = null;
  }, [clearTimer, releaseWakeLock, clearSchedule]);

  const clearInterruptionState = useCallback(() => {
    interruptionStateRef.current = null;
    setShowInterruptionModal(false);
    setInterruptedMinutes(0);
  }, []);

  // ── 開始 ──

  const startPomodoro = useCallback(
    (task: PomodoroTask) => {
      const needsNotificationPermission =
        typeof Notification !== "undefined" && Notification.permission === "default";
      if (needsNotificationPermission) {
        Notification.requestPermission();
      }

      const now = new Date();
      const nowIso = now.toISOString();
      sessionStartRef.current = nowIso;
      setAutoRecordedEntryId(null);
      resetAutoRecordRef();
      setState({
        status: POMODORO_STATUS.WORKING as typeof POMODORO_STATUS.WORKING,
        taskId: task.id,
        taskTitle: task.title,
        goalId: task.goalId,
        goalColor: task.goalColor,
        timeRemaining: WORK_DURATION,
        totalDuration: WORK_DURATION,
        sessionCount: 0,
        startedAt: nowIso,
      });
      setIsPaused(false);
      setShowCompletionModal(false);
      requestWakeLock();

      const notifyAt = new Date(now.getTime() + WORK_DURATION * 1000).toISOString();
      scheduleSessionEnd(task.id, nowIso, notifyAt);
    },
    [requestWakeLock, resetAutoRecordRef, sessionStartRef, scheduleSessionEnd],
  );

  // ── 一時停止 / 再開 ──

  const pausePomodoro = useCallback(() => {
    setIsPaused(true);
    setState((prev) => ({ ...prev, startedAt: null }));
    releaseWakeLock();
    // 一時停止中は終了時刻が不定になるため、Push スケジュールを取り消す
    clearSchedule();
  }, [releaseWakeLock, clearSchedule]);

  const resumePomodoro = useCallback(() => {
    const { status, taskId, totalDuration, timeRemaining } = state;
    const now = new Date();
    const elapsed = totalDuration - timeRemaining;
    const resumeAt = new Date(now.getTime() - elapsed * 1000);
    setState((prev) => ({ ...prev, startedAt: resumeAt.toISOString() }));
    setIsPaused(false);
    requestWakeLock();

    // 作業セッションの再開時のみ、残り時間から終了時刻を再計算して Push スケジュールを作り直す
    if (status === POMODORO_STATUS.WORKING && taskId) {
      const sessionStart = sessionStartRef.current ?? resumeAt.toISOString();
      const notifyAt = new Date(now.getTime() + timeRemaining * 1000).toISOString();
      scheduleSessionEnd(taskId, sessionStart, notifyAt);
    }
  }, [state, requestWakeLock, scheduleSessionEnd, sessionStartRef]);

  const dismissCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
    setIsLiveCompletion(false);
    setAutoRecordedEntryId(null);
    // 自動記録済みでタイマーが0のまま残っている場合は IDLE に遷移
    setState((prev) => {
      const isWorkingAndTimerExpired =
        prev.status === POMODORO_STATUS.WORKING && prev.timeRemaining === 0;
      if (!isWorkingAndTimerExpired) return prev;

      return {
        ...prev,
        status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
        startedAt: null,
      };
    });
  }, []);

  // ── 休憩 ──

  const startBreak = useCallback(() => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      status: POMODORO_STATUS.BREAK as typeof POMODORO_STATUS.BREAK,
      timeRemaining: SHORT_BREAK_DURATION,
      totalDuration: SHORT_BREAK_DURATION,
      startedAt: now,
    }));
    setIsPaused(false);
  }, []);

  const stopBreak = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  // ── 中断 ──

  const stopPomodoro = useCallback(() => {
    const isNotWorking = state.status !== POMODORO_STATUS.WORKING;
    if (isNotWorking) return;

    const elapsedSeconds = state.totalDuration - state.timeRemaining;
    const interruptedDurationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const sessionStartedAt =
      sessionStartRef.current ?? new Date(Date.now() - elapsedSeconds * 1000).toISOString();

    if (state.taskId) {
      interruptionStateRef.current = {
        taskId: state.taskId,
        startedAt: sessionStartedAt,
        durationMinutes: interruptedDurationMinutes,
      };
    }

    setInterruptedMinutes(interruptedDurationMinutes);
    setShowInterruptionModal(true);
    resetTimer();
  }, [state.status, state.totalDuration, state.timeRemaining, state.taskId, resetTimer]);

  const confirmInterruption = useCallback(
    async (saveEntry: boolean, reason: InterruptionReason | null, focusLevel: FocusLevel) => {
      if (!saveEntry || !interruptionStateRef.current) {
        toast("記録せずに終了しました");
        clearInterruptionState();
        return;
      }

      const { taskId, startedAt, durationMinutes } = interruptionStateRef.current;
      try {
        await createTimeEntry({
          taskId,
          startedAt,
          endedAt: new Date().toISOString(),
          durationMinutes,
          focusLevel,
          sessionType: "pomodoro",
          completed: false,
          interruptionReason: reason,
        });
        sessionCompleteListenersRef.current.forEach((listener) => listener());
        toast.success(`作業時間を記録しました（${durationMinutes}分）`);
      } catch (error) {
        console.error(error);
        toast.error("作業時間の記録に失敗しました");
      }
      clearInterruptionState();
    },
    [clearInterruptionState],
  );

  const dismissInterruptionModal = useCallback(() => {
    clearInterruptionState();
  }, [clearInterruptionState]);

  const onSessionComplete = useCallback((callback: () => void) => {
    sessionCompleteListenersRef.current.add(callback);
    return () => {
      sessionCompleteListenersRef.current.delete(callback);
    };
  }, []);

  // ── セッション完了/中断時に振り返り系の queryKey を invalidate して画面を自動更新 ──
  // import するのは queryKey Factory（定数）のみ（跨ぎ invalidate の例外）。
  useEffect(() => {
    return onSessionComplete(() => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.all });
      queryClient.invalidateQueries({ queryKey: insightKeys.all });
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    });
  }, [onSessionComplete, queryClient]);

  return (
    <PomodoroContext.Provider
      value={{
        state,
        isPaused,
        showCompletionModal,
        isLiveCompletion,
        showInterruptionModal,
        interruptedMinutes,
        todayPomodoroCount,
        autoRecordedEntryId,
        startPomodoro,
        pausePomodoro,
        resumePomodoro,
        stopPomodoro,
        stopBreak,
        updateFocusLevel,
        dismissCompletionModal,
        startBreak,
        confirmInterruption,
        dismissInterruptionModal,
        onSessionComplete,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
};
