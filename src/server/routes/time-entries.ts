import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { createTimeEntry, updateTimeEntry } from "../_logic/time-entries/mutations";
import { fetchTimeEntriesByUser } from "../_logic/time-entries/queries";
import { AppError } from "../lib/errors";
import { validationHook } from "../lib/validation";

import {
  createTimeEntrySchema,
  listTimeEntriesQuerySchema,
  updateTimeEntrySchema,
} from "./time-entries.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// GET /api/time-entries?taskId=&sessionType=&completed=&from=&to=
app.get("/", vValidator("query", listTimeEntriesQuerySchema, validationHook), async (c) => {
  const { taskId, sessionType, completed, from, to } = c.req.valid("query");
  const data = await fetchTimeEntriesByUser(c.get("db"), c.get("userId"), {
    taskId,
    sessionType,
    completed: completed === undefined ? undefined : completed === "true",
    from,
    to,
  });
  return c.json({ data });
});

// POST /api/time-entries（冪等: 既存なら 200、新規なら 201）
app.post("/", vValidator("json", createTimeEntrySchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const { entry, created } = await createTimeEntry(c.get("db"), c.get("userId"), input);
  return c.json({ data: entry }, created ? 201 : 200);
});

// PATCH /api/time-entries/:id
app.patch("/:id", vValidator("json", updateTimeEntrySchema, validationHook), async (c) => {
  const id = c.req.param("id");
  if (!id) throw new AppError("not_found", "タイムエントリが見つかりません");
  const input = c.req.valid("json");
  const data = await updateTimeEntry(c.get("db"), c.get("userId"), id, input);
  if (!data) throw new AppError("not_found", "タイムエントリが見つかりません");
  return c.json({ data });
});

export default app;
