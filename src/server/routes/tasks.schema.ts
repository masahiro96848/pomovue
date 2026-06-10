import * as v from "valibot";

const taskStatus = v.picklist(["todo", "done"]);
const taskPriority = v.picklist(["high"]);
const dateOnly = v.pipe(v.string(), v.isoDate("YYYY-MM-DD 形式で入力してください"));
const dateTime = v.pipe(v.string(), v.isoTimestamp("日時の形式が不正です"));
const estimatedPomodoros = v.pipe(
  v.number(),
  v.integer("整数で入力してください"),
  v.minValue(1, "1以上で入力してください"),
  v.maxValue(20, "20以下で入力してください"),
);

const startBeforeEndMessage = "開始時刻は終了時刻より前にしてください";

export const listTasksQuerySchema = v.object({
  goalId: v.optional(v.string()),
  status: v.optional(taskStatus),
  // 予定日がこの日付より前のタスクのみ（やり残し抽出）。判定は scheduledDate < overdueBefore。
  overdueBefore: v.optional(dateOnly),
  // none = scheduledDate 未設定（真の未計画 / バックログ）のみ。
  scheduled: v.optional(v.picklist(["none"])),
});

export const calendarTasksQuerySchema = v.pipe(
  v.object({
    from: dateOnly,
    to: dateOnly,
  }),
  v.forward(
    v.check((input) => input.from <= input.to, "from は to 以前にしてください"),
    ["to"],
  ),
);

export const createTaskSchema = v.pipe(
  v.object({
    title: v.pipe(
      v.string(),
      v.minLength(1, "タスク名を入力してください"),
      v.maxLength(200, "200文字以内で入力してください"),
    ),
    description: v.optional(v.pipe(v.string(), v.maxLength(2000))),
    goalId: v.optional(v.string()),
    priority: v.optional(taskPriority),
    scheduledDate: v.optional(dateOnly),
    scheduledStartTime: v.optional(dateTime),
    scheduledEndTime: v.optional(dateTime),
    estimatedPomodoros: v.optional(estimatedPomodoros),
  }),
  v.forward(
    v.check(
      (input) =>
        !input.scheduledStartTime ||
        !input.scheduledEndTime ||
        new Date(input.scheduledStartTime) < new Date(input.scheduledEndTime),
      startBeforeEndMessage,
    ),
    ["scheduledEndTime"],
  ),
);

export const updateTaskSchema = v.pipe(
  v.object({
    title: v.optional(
      v.pipe(
        v.string(),
        v.minLength(1, "タスク名を入力してください"),
        v.maxLength(200, "200文字以内で入力してください"),
      ),
    ),
    description: v.nullish(v.pipe(v.string(), v.maxLength(2000))),
    goalId: v.nullish(v.string()),
    priority: v.nullish(taskPriority),
    status: v.optional(taskStatus),
    scheduledDate: v.nullish(dateOnly),
    scheduledStartTime: v.nullish(dateTime),
    scheduledEndTime: v.nullish(dateTime),
    estimatedPomodoros: v.nullish(estimatedPomodoros),
    addedToTodayAt: v.nullish(dateTime),
  }),
  v.forward(
    v.check(
      (input) =>
        !input.scheduledStartTime ||
        !input.scheduledEndTime ||
        new Date(input.scheduledStartTime) < new Date(input.scheduledEndTime),
      startBeforeEndMessage,
    ),
    ["scheduledEndTime"],
  ),
);
