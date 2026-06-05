import { PiBellDuotone, PiSpeakerHighDuotone, PiWarningDuotone } from "react-icons/pi";

import { SettingToggle } from "./ui/SettingToggle";

type BrowserPermission = NotificationPermission | "unsupported";

type Props = {
  notificationEnabled: boolean;
  soundEnabled: boolean;
  browserPermission: BrowserPermission;
  onToggleNotification: (enabled: boolean) => void;
  onToggleSound: (enabled: boolean) => void;
};

const PERMISSION_MESSAGE: Record<BrowserPermission, string> = {
  granted: "ブラウザの通知が許可されています。",
  denied: "ブラウザで通知がブロックされています。ブラウザの設定から許可してください。",
  default: "通知をオンにすると、ブラウザの許可をリクエストします。",
  unsupported: "お使いのブラウザは通知に対応していません。",
};

export const NotificationPresenter = ({
  notificationEnabled,
  soundEnabled,
  browserPermission,
  onToggleNotification,
  onToggleSound,
}: Props) => {
  const isNotificationUnsupported = browserPermission === "unsupported";
  const isPermissionBlocked = browserPermission === "denied";

  return (
    <div className="flex flex-col gap-6">
      {/* デスクトップ通知 */}
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-6 py-4">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiBellDuotone className="text-muted-foreground size-4" />
            デスクトップ通知
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">
            ポモドーロの終了をブラウザの通知でお知らせします
          </p>
        </div>
        <div className="flex flex-col gap-4 px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-foreground text-sm">デスクトップ通知を受け取る</p>
            <SettingToggle
              checked={notificationEnabled}
              disabled={isNotificationUnsupported}
              label="デスクトップ通知"
              onChange={onToggleNotification}
            />
          </div>

          {isPermissionBlocked ? (
            <div className="border-destructive/30 text-destructive flex items-start gap-2.5 rounded-lg border border-dashed px-4 py-3">
              <PiWarningDuotone className="mt-0.5 size-4 shrink-0" />
              <p className="text-xs leading-relaxed">{PERMISSION_MESSAGE.denied}</p>
            </div>
          ) : (
            <p className="text-muted-foreground text-xs leading-relaxed">
              {PERMISSION_MESSAGE[browserPermission]}
            </p>
          )}
        </div>
      </div>

      {/* サウンド */}
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-6 py-4">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiSpeakerHighDuotone className="text-muted-foreground size-4" />
            サウンド
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">
            ポモドーロの終了時に通知音を再生します
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <p className="text-foreground text-sm">通知音を再生する</p>
          <SettingToggle checked={soundEnabled} label="通知音" onChange={onToggleSound} />
        </div>
      </div>
    </div>
  );
};
