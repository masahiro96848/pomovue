import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { createGoal } from "../_logic/goals/create-goal";
import { deleteGoal } from "../_logic/goals/delete-goal";
import { fetchGoalById } from "../_logic/goals/fetch-goal";
import { fetchGoalsByUser } from "../_logic/goals/fetch-goals";
import { updateGoal } from "../_logic/goals/update-goal";
import { AppError } from "../lib/errors";
import { validationHook } from "../lib/validation";

import { createGoalSchema, listGoalsQuerySchema, updateGoalSchema } from "./goals.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// GET /api/goals?status=
app.get("/", vValidator("query", listGoalsQuerySchema, validationHook), async (c) => {
  const { status } = c.req.valid("query");
  const data = await fetchGoalsByUser(c.get("db"), c.get("userId"), status);
  return c.json({ data });
});

// POST /api/goals
app.post("/", vValidator("json", createGoalSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await createGoal(c.get("db"), c.get("userId"), input);
  return c.json({ data }, 201);
});

// GET /api/goals/:id
app.get("/:id", async (c) => {
  const data = await fetchGoalById(c.get("db"), c.get("userId"), c.req.param("id"));
  if (!data) throw new AppError("not_found", "ゴールが見つかりません");
  return c.json({ data });
});

// PATCH /api/goals/:id
app.patch("/:id", vValidator("json", updateGoalSchema, validationHook), async (c) => {
  const id = c.req.param("id");
  if (!id) throw new AppError("not_found", "ゴールが見つかりません");
  const input = c.req.valid("json");
  const data = await updateGoal(c.get("db"), c.get("userId"), id, input);
  if (!data) throw new AppError("not_found", "ゴールが見つかりません");
  return c.json({ data });
});

// DELETE /api/goals/:id
app.delete("/:id", async (c) => {
  const ok = await deleteGoal(c.get("db"), c.get("userId"), c.req.param("id"));
  if (!ok) throw new AppError("not_found", "ゴールが見つかりません");
  return c.body(null, 204);
});

export default app;
