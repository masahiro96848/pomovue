import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { completeOnboarding } from "../_logic/onboarding/mutations";
import { validationHook } from "../lib/validation";

import { completeOnboardingSchema } from "./onboarding.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// POST /api/onboarding
app.post("/", vValidator("json", completeOnboardingSchema, validationHook), async (c) => {
  const input = c.req.valid("json");
  const data = await completeOnboarding(c.get("db"), c.get("userId"), input);
  return c.json({ data }, 201);
});

export default app;
