import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { createTask, deleteTask, updateTask } from "../_logic/tasks/mutations";
import { fetchTaskById, fetchTasksByUser } from "../_logic/tasks/queries";
import { AppError } from "../lib/errors";
import { validationHook } from "../lib/validation";

import { createTaskSchema, listTasksQuerySchema, updateTaskSchema } from "./tasks.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// GET /api/tasks?goalId=&status=
app.get("/", vValidator("query", listTasksQuerySchema, validationHook), async (c) => {
  const { goalId, status } = c.req.valid("query");
  const data = await fetchTasksByUser(c.get("db"), c.get("userId"), { goalId, status });
  return c.json({ data });
});

// POST /api/tasks
app.post("/", vValidator("json", createTaskSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await createTask(c.get("db"), c.get("userId"), input);
  return c.json({ data }, 201);
});

// GET /api/tasks/:id
app.get("/:id", async (c) => {
  const data = await fetchTaskById(c.get("db"), c.get("userId"), c.req.param("id"));
  if (!data) throw new AppError("not_found", "タスクが見つかりません");
  return c.json({ data });
});

// PATCH /api/tasks/:id
app.patch("/:id", vValidator("json", updateTaskSchema, validationHook), async (c) => {
  const id = c.req.param("id");
  if (!id) throw new AppError("not_found", "タスクが見つかりません");
  const input = c.req.valid("json");
  const data = await updateTask(c.get("db"), c.get("userId"), id, input);
  if (!data) throw new AppError("not_found", "タスクが見つかりません");
  return c.json({ data });
});

// DELETE /api/tasks/:id
app.delete("/:id", async (c) => {
  const ok = await deleteTask(c.get("db"), c.get("userId"), c.req.param("id"));
  if (!ok) throw new AppError("not_found", "タスクが見つかりません");
  return c.body(null, 204);
});

export default app;
