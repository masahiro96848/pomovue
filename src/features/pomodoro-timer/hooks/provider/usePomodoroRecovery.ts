"use client";

import { useCallback, useEffect, useRef } from "react";

// ────────────────────────────────────────
// usePomodoroRecovery
//
// FCM 通知タップ経由でクロスコンテキストのポモドーロ完了モーダルを表示する。
//
// TimeEntry の作成はサーバーサイド（Edge Function）が担当するため、
// このフックは entryId を受け取ってモーダルを表示するだけ。
//
// 受信経路（2経路）:
//   経路A: URL パラメータ（pomodoroEntryId）— navigate 成功時
//   経路B: SW からの postMessage（POMODORO_RECOVERY）— iOS PWA で navigate が効かない場合
//
// 二重表示防止:
//   - processedRef で同一 entryId の重複処理を防止
//   - sessionStorage で PWA 再起動後の同通知再タップを防止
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

  const showRecoveryModal = useCallback(
    (entryId: string, sessionStart: string | null): void => {
      // 同一タブ内で同じ entryId を2回処理しない
      if (processedRef.current.has(entryId)) return;

      // 同一セッションが既に記録済み（同一デバイスの autoRecord）
      if (sessionStart && sessionStartRef.current === sessionStart) return;

      // sessionStorage で PWA 再起動後の同通知再タップを防止
      const recoveredEntries = sessionStorage.getItem(RECOVERY_STORAGE_KEY) ?? "";
      const isAlreadyRecovered = recoveredEntries.includes(entryId);
      if (isAlreadyRecovered) return;

      processedRef.current.add(entryId);
      sessionStorage.setItem(RECOVERY_STORAGE_KEY, `${recoveredEntries}${entryId},`);

      // サーバーが既に TimeEntry を作成済みなので、モーダル表示のみ
      setAutoRecordedEntryId(entryId);
      setShowCompletionModal(true);
      setTodayPomodoroCount((prev) => prev + 1);
      onSessionCompleteListeners.current.forEach((cb) => cb());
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
    const entryId = params.get("pomodoroEntryId");
    const sessionStart = params.get("pomodoroSessionStart");

    if (!entryId) return;

    // URL パラメータを即座にクリア（ブラウザバック対策）
    const url = new URL(window.location.href);
    url.searchParams.delete("pomodoroEntryId");
    url.searchParams.delete("pomodoroTaskId");
    url.searchParams.delete("pomodoroSessionStart");
    window.history.replaceState({}, "", url.pathname + url.search);

    showRecoveryModal(entryId, sessionStart);
  }, [showRecoveryModal]);

  // 経路B: SW からの postMessage で復元（iOS PWA で navigate が効かない場合）
  useEffect(() => {
    const handleMessage = (event: MessageEvent): void => {
      if (event.data?.type !== "POMODORO_RECOVERY") return;

      const { entryId, sessionStart } = event.data;
      if (!entryId) return;

      showRecoveryModal(entryId, sessionStart ?? null);
    };

    navigator.serviceWorker?.addEventListener("message", handleMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", handleMessage);
    };
  }, [showRecoveryModal]);
};
