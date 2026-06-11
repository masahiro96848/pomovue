import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";

import { addDaysUTC, getSundayUTC, getWeekEndUTC, toDateStringUTC } from "@shared/lib/date";

import {
  aggregatePlanSummary,
  aggregateWeekStats,
  aggregateWeekSummary,
  buildNavigation,
  fetchOldestWeekStart,
  fetchReviewNotes,
  upsertReviewNotes,
} from "../_logic/weekly-reviews";
import { validationHook } from "../lib/validation";

import { listWeeklyReviewQuerySchema, upsertWeeklyReviewSchema } from "./weekly-reviews.schema";

import type { AppEnv } from "../types";

const app = new Hono<AppEnv>();

// GET /api/weekly-reviews?start=YYYY-MM-DD
// start 省略時は「直前の完結した週」。対象週の統計・前週サマリー・ナビゲーション・メモを返す。
app.get("/", vValidator("query", listWeeklyReviewQuerySchema, validationHook), async (c) => {
  const db = c.get("db");
  const userId = c.get("userId");
  const { start } = c.req.valid("query");

  const currentWeekStart = getSundayUTC(new Date());
  const targetWeekStart = start
    ? new Date(`${start}T00:00:00.000Z`)
    : addDaysUTC(currentWeekStart, -7);
  const targetWeekEnd = getWeekEndUTC(targetWeekStart);
  const prevWeekStart = addDaysUTC(targetWeekStart, -7);
  const prevWeekEnd = getWeekEndUTC(prevWeekStart);

  const [oldestWeekStart, weekStats, prevWeekSummaryRaw, planSummary, notes] = await Promise.all([
    fetchOldestWeekStart(db, userId),
    aggregateWeekStats(db, userId, targetWeekStart, targetWeekEnd),
    aggregateWeekSummary(db, userId, prevWeekStart, prevWeekEnd),
    aggregatePlanSummary(db, userId, targetWeekStart, targetWeekEnd),
    fetchReviewNotes(db, userId, toDateStringUTC(targetWeekStart)),
  ]);

  // TimeEntry が 1 件も無ければデータなし
  if (!oldestWeekStart) {
    return c.json({
      data: {
        review: null,
        prevWeekSummary: null,
        stats: null,
        planSummary: null,
        navigation: { prevWeekStart: null, nextWeekStart: null },
      },
    });
  }

  const prevWeekSummary = prevWeekSummaryRaw.pomodoroCount > 0 ? prevWeekSummaryRaw : null;
  const navigation = buildNavigation({ oldestWeekStart, currentWeekStart, targetWeekStart });

  return c.json({
    data: {
      review: {
        weekStartDate: toDateStringUTC(targetWeekStart),
        weekEndDate: toDateStringUTC(addDaysUTC(targetWeekStart, 6)),
        pomodoroCount: weekStats.summary.pomodoroCount,
        totalMinutes: weekStats.summary.totalMinutes,
        goalSnapshot: notes?.goalSnapshot ?? null,
        summary: weekStats.summary,
        reflectionNote: notes ? { nextAction: notes.nextAction, memo: notes.memo } : null,
      },
      prevWeekSummary,
      planSummary,
      stats: {
        byDayOfWeek: weekStats.byDayOfWeek,
        byGoal: weekStats.byGoal,
        byFocusLevel: weekStats.byFocusLevel,
        interruptionStats: weekStats.interruptionStats,
        byTimeOfDay: weekStats.byTimeOfDay,
        maxStreak: weekStats.maxStreak,
      },
      navigation,
    },
  });
});

// PATCH /api/weekly-reviews — 週次レビューのメモ・ネクストアクションを upsert する
app.patch("/", vValidator("json", upsertWeeklyReviewSchema, validationHook), async (c) => {
  const { weekStartDate, nextAction, memo } = c.req.valid("json");
  const data = await upsertReviewNotes(c.get("db"), c.get("userId"), weekStartDate, {
    nextAction: nextAction ?? null,
    memo: memo ?? null,
  });
  return c.json({ data });
});

export default app;
