import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { deleteFcmToken, upsertFcmToken } from "../_logic/push-subscriptions/mutations";
import { validationHook } from "../lib/validation";

import { createFcmTokenSchema, deleteFcmTokenSchema } from "./push-subscriptions.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// POST /api/push-subscriptions（FCM トークン upsert）
app.post("/", vValidator("json", createFcmTokenSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await upsertFcmToken(c.get("db"), c.get("userId"), input);
  return c.json({ data }, 201);
});

// DELETE /api/push-subscriptions（FCM トークン削除）
app.delete("/", vValidator("json", deleteFcmTokenSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  await deleteFcmToken(c.get("db"), c.get("userId"), input);
  return c.json({ data: { deleted: true } });
});

export default app;
