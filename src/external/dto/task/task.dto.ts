import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["high"]);

export const createTaskSchema = z.object({
  goalId: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().uuid("ゴールを選択してください").optional()),
  milestoneId: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().uuid().optional()),
  title: z.string().min(1, "タスク名を入力してください").max(200, "200文字以内で入力してください"),
  description: z.string().max(2000).optional(),
  priority: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(taskPrioritySchema.optional()),
  deadline: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().date().optional()),
  scheduledDate: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().date().nullable().optional()),
  scheduledStartTime: z.string().datetime().nullable().optional(),
  scheduledEndTime: z.string().datetime().nullable().optional(),
  estimatedPomodoros: z.number().int().min(1).max(20).nullable().optional(),
});

/** nullable 変換ヘルパー: "" | null → null, undefined → undefined, それ以外はそのまま */
const nullableString = () =>
  z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v === "" || v === null ? null : v === undefined ? undefined : v));

export const updateTaskSchema = z.object({
  goalId: nullableString().pipe(z.string().uuid().nullable().optional()),
  milestoneId: nullableString().pipe(z.string().uuid().nullable().optional()),
  title: z
    .string()
    .min(1, "タスク名を入力してください")
    .max(200, "200文字以内で入力してください")
    .optional(),
  description: z.string().max(2000).optional(),
  priority: nullableString().pipe(taskPrioritySchema.nullable().optional()),
  deadline: nullableString().pipe(z.string().date().nullable().optional()),
  scheduledDate: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v === undefined ? undefined : v))
    .pipe(z.string().date().nullable().optional()),
  scheduledStartTime: z.string().datetime().nullable().optional(),
  scheduledEndTime: z.string().datetime().nullable().optional(),
  estimatedPomodoros: z.number().int().min(1).max(20).nullable().optional(),
  status: taskStatusSchema.optional(),
  addedToTodayAt: z.string().datetime().nullable().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
