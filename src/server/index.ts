import { swaggerUI } from "@hono/swagger-ui";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";

import openApiSpec from "../../api-spec/openapi.yaml";
import { runPomodoroPushCron } from "./_logic/pomodoro-schedules/cron";
import { createAuth } from "./better-auth";
import { authMiddleware } from "./middleware/auth";
import { dbMiddleware } from "./middleware/db";
import { errorHandler } from "./middleware/error";
import goals from "./routes/goals";
import insights from "./routes/insights";
import onboarding from "./routes/onboarding";
import pomodoroSchedules from "./routes/pomodoro-schedules";
import pushSubscriptions from "./routes/push-subscriptions";
import settings from "./routes/settings";
import tasks from "./routes/tasks";
import timeEntries from "./routes/time-entries";
import weeklyReviews from "./routes/weekly-reviews";

import type { AppEnv } from "./types";

const app = new Hono<AppEnv>();

app.onError(errorHandler);

app.get("/", (c) => c.json({ ok: true, service: "growvie" }));

// API ドキュメント（開発時のみ）。仕様は api-spec/openapi.yaml が Source of Truth
const requireDocsEnabled = createMiddleware<AppEnv>(async (c, next) => {
  if (c.env.ENABLE_API_DOCS !== "true") return c.notFound();
  return next();
});

app.get("/api-spec/openapi.yaml", requireDocsEnabled, (c) =>
  c.body(openApiSpec, 200, { "Content-Type": "application/yaml" }),
);
app.get("/docs", requireDocsEnabled, swaggerUI({ url: "/api-spec/openapi.yaml" }));

// Better Auth: sign-up / sign-in / get-session / sign-out 等を一括ハンドル。
// 認証必須ミドルウェアより前に登録し、認証エンドポイント自身は素通しさせる。
app.on(["GET", "POST"], "/api/auth/*", (c) => {
  const auth = createAuth(c.env);
  return auth.handler(c.req.raw);
});

// 認証必須 API: per-request Drizzle Client + Better Auth セッション検証
app.use("/api/*", dbMiddleware, authMiddleware);

// 認証必須: 現在のセッションユーザー
app.get("/api/me", (c) => c.json({ data: { userId: c.get("userId") } }));

app.route("/api/goals", goals);
app.route("/api/tasks", tasks);
app.route("/api/time-entries", timeEntries);
app.route("/api/weekly-reviews", weeklyReviews);
app.route("/api/insights", insights);
app.route("/api/onboarding", onboarding);
app.route("/api/pomodoro-schedules", pomodoroSchedules);
app.route("/api/push-subscriptions", pushSubscriptions);
app.route("/api/settings", settings);

// Cron（scheduled）: 毎分起動し、通知時刻が到来したポモドーロ Push を送信する。
// HTTP ミドルウェアは通らないため runPomodoroPushCron 内で自前の DB クライアントを作る。
const scheduled = async (
  _controller: ScheduledController,
  env: AppEnv["Bindings"],
  ctx: ExecutionContext,
): Promise<void> => {
  ctx.waitUntil(runPomodoroPushCron(env));
};

export default { fetch: app.fetch, scheduled };
