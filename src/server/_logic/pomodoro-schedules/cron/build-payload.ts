import type { FcmPushPayload } from "@server/lib/fcm";
import type { DueSchedule } from "./fetch-due-schedules";

// Service Worker の onBackgroundMessage が表示する data-only ペイロードを組み立てる。
// entryId は Cron が記録した TimeEntry の id。通知タップ時の振り返り遷移に使う。
export const buildPomodoroPushPayload = (
  schedule: DueSchedule,
  entryId: string,
): FcmPushPayload => ({
  title: "ポモドーロ完了",
  body: `「${schedule.taskTitle}」の作業セッションが終了しました`,
  taskId: schedule.taskId,
  sessionStart: schedule.sessionStart.toISOString(),
  entryId,
});
