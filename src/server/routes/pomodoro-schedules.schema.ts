import * as v from "valibot";

const dateTime = v.pipe(v.string(), v.isoTimestamp("日時の形式が不正です"));

export const createPomodoroScheduleSchema = v.object({
  taskId: v.string(),
  notifyAt: dateTime,
  sessionStart: dateTime,
  fcmTokenId: v.nullish(v.string()),
});
