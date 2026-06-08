import * as v from "valibot";

const focusLevel = v.picklist(["high", "medium", "low"]);
const sessionType = v.picklist(["pomodoro", "manual"]);
const interruptionReason = v.picklist(["external", "self", "meeting", "other"]);
const dateTime = v.pipe(v.string(), v.isoTimestamp("日時の形式が不正です"));
const durationMinutes = v.pipe(
  v.number(),
  v.integer("整数で入力してください"),
  v.minValue(1, "1以上で入力してください"),
);

const startBeforeEndMessage = "開始時刻は終了時刻より前にしてください";

export const listTimeEntriesQuerySchema = v.object({
  taskId: v.optional(v.string()),
  sessionType: v.optional(sessionType),
  completed: v.optional(v.picklist(["true", "false"])),
  from: v.optional(dateTime),
  to: v.optional(dateTime),
});

export const createTimeEntrySchema = v.pipe(
  v.object({
    taskId: v.string(),
    startedAt: dateTime,
    endedAt: dateTime,
    durationMinutes,
    focusLevel: v.nullish(focusLevel),
    sessionType,
    completed: v.optional(v.boolean()),
    interruptionReason: v.nullish(interruptionReason),
  }),
  v.forward(
    v.check((input) => new Date(input.startedAt) < new Date(input.endedAt), startBeforeEndMessage),
    ["endedAt"],
  ),
);

export const updateTimeEntrySchema = v.object({
  focusLevel: v.nullable(focusLevel),
});
