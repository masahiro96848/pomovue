"use client";

import { useCallback, useEffect, useRef } from "react";

import { WORK_MINUTES } from "../../constants/pomodoro-settings";
import { createTimeEntryMutation } from "../mutation/createTimeEntryMutation";

// ────────────────────────────────────────
// usePomodoroRecovery
//
// FCM 通知タップ経由でクロスコンテキストのポモドーロを自動記録する。
//
// iOS では Chrome と PWA が localStorage を共有しないため、
// 通知タップ時に URL パラメータ or SW postMessage でセッション情報を受け取り、
// PWA 側で TimeEntry を作成する。
//
// 記録トリガー（2経路）:
//   経路A: URL パラメータ（pomodoroTaskId, pomodoroSessionStart）— navigate 成功時
//   経路B: SW からの postMessage（POMODORO_RECOVERY）— iOS PWA で navigate が効かない場合
//
// 二重記録防止（3レイヤー）:
//   1. sessionStartRef 比較 — 同一デバイスで autoRecord 済みならスキップ
//   2. history.replaceState + processedRef — ブラウザバックや再レンダリング防止
//   3. sessionStorage — PWA 再起動後の同通知再タップ防止
// ────────────────────────────────────────

const RECOVERY_STORAGE_KEY = "pomovue:recovered-sessions";

type UsePomodoroRecoveryParams = {
  sessionStartRef: React.RefObject<string | null>;
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoRecordedEntryId: React.Dispatch<React.SetStateAction<string | null>>;
  setTodayPomodoroCount: React.Dispatch<React.SetStateAction<number>>;
  onSessionCompleteListeners: React.RefObject<Set<() => void>>;
};

export const usePomodoroRecovery = ({
  sessionStartRef,
  setShowCompletionModal,
  setAutoRecordedEntryId,
  setTodayPomodoroCount,
  onSessionCompleteListeners,
}: UsePomodoroRecoveryParams): void => {
  const processedRef = useRef<Set<string>>(new Set());

  const recoverSession = useCallback(
    (taskId: string, sessionStart: string): void => {
      // 同一タブ内で同じ sessionStart を2回処理しない
      if (processedRef.current.has(sessionStart)) return;

      // 同一セッションが既に記録済み（同一デバイスの autoRecord）
      const isSameSession = sessionStartRef.current === sessionStart;
      if (isSameSession) return;

      // sessionStorage で PWA 再起動後の同通知再タップを防止
      const recoveredSessions = sessionStorage.getItem(RECOVERY_STORAGE_KEY) ?? "";
      const isAlreadyRecovered = recoveredSessions.includes(sessionStart);
      if (isAlreadyRecovered) return;

      processedRef.current.add(sessionStart);
      sessionStorage.setItem(RECOVERY_STORAGE_KEY, `${recoveredSessions}${sessionStart},`);

      const endedAt = new Date().toISOString();

      createTimeEntryMutation({
        taskId,
        startedAt: sessionStart,
        endedAt,
        durationMinutes: WORK_MINUTES,
        focusLevel: null,
        sessionType: "pomodoro",
        completed: true,
      }).then((entryId) => {
        setAutoRecordedEntryId(entryId);
        setShowCompletionModal(true);
        setTodayPomodoroCount((prev) => prev + 1);
        onSessionCompleteListeners.current.forEach((cb) => cb());
      });
    },
    [
      sessionStartRef,
      setShowCompletionModal,
      setAutoRecordedEntryId,
      setTodayPomodoroCount,
      onSessionCompleteListeners,
    ],
  );

  // 経路A: URL パラメータから復元（navigate 成功時）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const taskId = params.get("pomodoroTaskId");
    const sessionStart = params.get("pomodoroSessionStart");

    if (!taskId || !sessionStart) return;

    // URL パラメータを即座にクリア（ブラウザバック対策）
    const url = new URL(window.location.href);
    url.searchParams.delete("pomodoroTaskId");
    url.searchParams.delete("pomodoroSessionStart");
    window.history.replaceState({}, "", url.pathname + url.search);

    recoverSession(taskId, sessionStart);
  }, [recoverSession]);

  // 経路B: SW からの postMessage で復元（iOS PWA で navigate が効かない場合）
  useEffect(() => {
    const handleMessage = (event: MessageEvent): void => {
      if (event.data?.type !== "POMODORO_RECOVERY") return;

      const { taskId, sessionStart } = event.data;
      if (!taskId || !sessionStart) return;

      recoverSession(taskId, sessionStart);
    };

    navigator.serviceWorker?.addEventListener("message", handleMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", handleMessage);
    };
  }, [recoverSession]);
};
