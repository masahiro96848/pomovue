import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import {
  createPomodoroSchedule,
  deletePendingSchedules,
} from "../_logic/pomodoro-schedules/mutations";
import { validationHook } from "../lib/validation";

import { createPomodoroScheduleSchema } from "./pomodoro-schedules.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// POST /api/pomodoro-schedules（未通知スケジュールを置き換えて作成）
app.post("/", vValidator("json", createPomodoroScheduleSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await createPomodoroSchedule(c.get("db"), c.get("userId"), input);
  return c.json({ data }, 201);
});

// DELETE /api/pomodoro-schedules（未通知スケジュールを全削除）
app.delete("/", async (c) => {
  await deletePendingSchedules(c.get("db"), c.get("userId"));
  return c.json({ data: { deleted: true } });
});

export default app;
