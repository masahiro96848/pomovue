import { z } from "zod";

export const targetUnitSchema = z.enum(["pomo", "hours"]);

export const directionSchema = z.enum(["min"]);

export const actionSourceSchema = z.enum(["auto", "manual"]);

export const nextActionItemSchema = z.object({
  text: z.string().min(1, "テキストを入力してください").max(200, "200文字以内で入力してください"),
  goalId: z.string().uuid().nullable(),
  targetValue: z.number().int().positive().nullable(),
  targetUnit: targetUnitSchema.nullable(),
  direction: directionSchema.nullable(),
  adopted: z.boolean(),
  source: actionSourceSchema,
});

export const nextActionsSchema = z
  .array(nextActionItemSchema)
  .max(10, "アクションは10個以内にしてください");

export type TargetUnit = z.infer<typeof targetUnitSchema>;
export type Direction = z.infer<typeof directionSchema>;
export type ActionSource = z.infer<typeof actionSourceSchema>;
export type NextActionItem = z.infer<typeof nextActionItemSchema>;
export type NextActions = z.infer<typeof nextActionsSchema>;
