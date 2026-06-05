import { createDb } from "@server/lib/create-db";
import { getFcmAccessToken, readFcmCredentials, sendFcm } from "@server/lib/fcm";

import { deleteFcmToken } from "../../push-subscriptions/mutations";
import { fetchFcmTokenById } from "../../push-subscriptions/queries";
import { ensurePomodoroTimeEntry } from "../../time-entries/mutations";
import { markScheduleNotified } from "../mutations";

import { buildPomodoroPushPayload } from "./build-payload";
import { fetchDueSchedules } from "./fetch-due-schedules";

import type { AppEnv } from "@server/types";

// ────────────────────────────────────────
// runPomodoroPushCron — Cron（scheduled）本体。
//
// 通知時刻が到来した未通知スケジュールを引き、ポモを開始したデバイス（schedule.fcmTokenId）
// へ Push 送信し、送信済み（notified=true）に更新する。失効トークンは掃除する。
//
// 送信可否によらず TimeEntry をサーバ側で冪等に記録する。タブを閉じた / 端末スリープ等の
// バックグラウンド完了でも記録が残り、開いたままのクライアント自動記録とは衝突せず二重化しない。
//
// 認証は無い（システム処理）が、全クエリが userId スコープなので越境はしない。
// notified フラグで二重送信を防ぎ、LIMIT 超過分は次の分で回収する。
// fcmTokenId が無い / 削除済みなら送らず notified だけ立てる。
// ────────────────────────────────────────

const SEND_LIMIT = 500;

export const runPomodoroPushCron = async (env: AppEnv["Bindings"]): Promise<void> => {
  const creds = readFcmCredentials(env);
  // 未設定環境（preview / local 等）では何もしない
  if (!creds) return;

  const db = createDb(env);
  const due = await fetchDueSchedules(db, new Date(), SEND_LIMIT);
  if (due.length === 0) return;

  const accessToken = await getFcmAccessToken(creds);

  for (const schedule of due) {
    // 送信可否によらず TimeEntry を記録する（バックグラウンド完了の取りこぼし防止）。
    const entryId = await ensurePomodoroTimeEntry(db, schedule.userId, {
      taskId: schedule.taskId,
      sessionStart: schedule.sessionStart,
      notifyAt: schedule.notifyAt,
    });

    // 開始デバイスのトークンのみに送る。未指定 / 削除済みなら送信対象なし。
    const target = schedule.fcmTokenId
      ? await fetchFcmTokenById(db, schedule.userId, schedule.fcmTokenId)
      : undefined;

    if (target) {
      const payload = buildPomodoroPushPayload(schedule, entryId);
      const result = await sendFcm(accessToken, creds.projectId, target.token, payload);
      // 失効トークンは削除（次回以降の不要送信を防ぐ）
      if (result.unregistered) {
        await deleteFcmToken(db, schedule.userId, { token: target.token });
      }
    }

    // 送信を試みたら notified を立てる（再送・二重通知を防ぐ）
    await markScheduleNotified(db, schedule.userId, schedule.id);
  }
};
