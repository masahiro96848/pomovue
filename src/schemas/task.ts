import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export const createTaskSchema = z.object({
  goalId: z.string().uuid("ゴールを選択してください"),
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
  category: z.string().max(50).optional(),
  deadline: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().date().optional()),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: taskStatusSchema.optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
