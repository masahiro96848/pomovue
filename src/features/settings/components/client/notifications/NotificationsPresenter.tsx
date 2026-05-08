"use client";

import { PiBellDuotone, PiSpeakerHighDuotone, PiWarningDuotone } from "react-icons/pi";

import { Toggle } from "../../ui/Toggle";

type Props = {
  notificationEnabled: boolean;
  soundEnabled: boolean;
  browserPermission: NotificationPermission | "unsupported";
  onToggleNotification: (enabled: boolean) => void;
  onToggleSound: (enabled: boolean) => void;
};

export const NotificationsPresenter = ({
  notificationEnabled,
  soundEnabled,
  browserPermission,
  onToggleNotification,
  onToggleSound,
}: Props) => {
  const isDenied = browserPermission === "denied";

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-4 py-4 sm:px-6">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiBellDuotone className="text-muted-foreground size-4" />
            ポモドーロ通知
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">
            タイマー完了時のデスクトップ通知と通知音の設定
          </p>
        </div>
        <div className="divide-border divide-y px-6">
          {/* デスクトップ通知 */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">デスクトップ通知</span>
              <span className="text-muted-foreground text-xs">
                ポモドーロ完了・休憩終了時にブラウザ通知を表示
              </span>
              {isDenied && (
                <span className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                  <PiWarningDuotone className="size-3.5" />
                  ブラウザの通知がブロックされています。ブラウザの設定から許可してください。
                </span>
              )}
            </div>
            <Toggle checked={notificationEnabled} onChange={onToggleNotification} />
          </div>

          {/* 通知音 */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <PiSpeakerHighDuotone className="text-muted-foreground size-3.5" />
                通知音
              </span>
              <span className="text-muted-foreground text-xs">タイマー完了時に通知音を再生</span>
            </div>
            <Toggle checked={soundEnabled} onChange={onToggleSound} />
          </div>
        </div>
      </div>

      {browserPermission === "unsupported" && (
        <p className="text-muted-foreground text-xs">
          このブラウザはデスクトップ通知に対応していません。通知音のみ利用できます。
        </p>
      )}
    </div>
  );
};
