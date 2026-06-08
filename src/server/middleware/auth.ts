import { createMiddleware } from "hono/factory";

import { createAuth } from "../better-auth";
import { AppError } from "../lib/errors";

import type { AppEnv } from "../types";

// Better Auth セッションを検証し c.set("userId") する。退会済み（deletedAt）は弾く。
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const auth = createAuth(c.env);
  const sessionData = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!sessionData || sessionData.user.deletedAt) {
    throw new AppError("unauthorized", "認証が必要です");
  }

  c.set("userId", sessionData.user.id);
  return next();
});
