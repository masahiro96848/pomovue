import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { softDeleteAccount, updateProfile, updateWeeklyGoal } from "../_logic/settings/mutations";
import { fetchProfile } from "../_logic/settings/queries";
import { AppError } from "../lib/errors";
import { validationHook } from "../lib/validation";

import { updateProfileSchema, updateWeeklyGoalSchema } from "./settings.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// GET /api/settings/profile
app.get("/profile", async (c) => {
  const data = await fetchProfile(c.get("db"), c.get("userId"));
  if (!data) throw new AppError("not_found", "ユーザーが見つかりません");
  return c.json({ data });
});

// PATCH /api/settings/profile
app.patch("/profile", vValidator("json", updateProfileSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await updateProfile(c.get("db"), c.get("userId"), input);
  if (!data) throw new AppError("not_found", "ユーザーが見つかりません");
  return c.json({ data });
});

// PATCH /api/settings/weekly-goal
app.patch("/weekly-goal", vValidator("json", updateWeeklyGoalSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await updateWeeklyGoal(c.get("db"), c.get("userId"), input);
  return c.json({ data });
});

// DELETE /api/settings/account
app.delete("/account", async (c) => {
  const data = await softDeleteAccount(c.get("db"), c.get("userId"));
  return c.json({ data });
});

export default app;
