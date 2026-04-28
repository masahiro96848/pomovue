import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { createTimeEntrySchema } from "@external/dto/time-entry/time-entry.dto";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { isValidDateString, parseJsonBody } from "@lib/api-validation";

const VALID_SESSION_TYPES = new Set(["pomodoro", "manual"]);
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");
    const date = searchParams.get("date");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const completed = searchParams.get("completed");
    const sessionType = searchParams.get("sessionType");
    const cursorParam = searchParams.get("cursor");
    const limitParam = searchParams.get("limit");

    // 日付バリデーション
    if (date && !isValidDateString(date)) {
      return errorResponse("validation_error", "date の形式が不正です（YYYY-MM-DD）", 422);
    }
    if (startDate && !isValidDateString(startDate)) {
      return errorResponse("validation_error", "startDate の形式が不正です（YYYY-MM-DD）", 422);
    }
    if (endDate && !isValidDateString(endDate)) {
      return errorResponse("validation_error", "endDate の形式が不正です（YYYY-MM-DD）", 422);
    }

    // sessionType バリデーション
    if (sessionType && !VALID_SESSION_TYPES.has(sessionType)) {
      return errorResponse("validation_error", "sessionType が不正です", 422);
    }

    const where: Record<string, unknown> = { userId: user.id };
    if (taskId) where.taskId = taskId;
    if (completed !== null) where.completed = completed === "true";
    if (sessionType) where.sessionType = sessionType;
    if (date) {
      const dayStart = new Date(`${date}T00:00:00Z`);
      const dayEnd = new Date(`${date}T23:59:59.999Z`);
      where.startedAt = { gte: dayStart, lte: dayEnd };
    } else if (startDate && endDate) {
      where.startedAt = {
        gte: new Date(`${startDate}T00:00:00Z`),
        lte: new Date(`${endDate}T23:59:59.999Z`),
      };
    }

    // ページネーション
    const limit = Math.min(Math.max(Number(limitParam) || DEFAULT_LIMIT, 1), MAX_LIMIT);

    const entries = await prisma.timeEntry.findMany({
      where,
      orderBy: { startedAt: "desc" as const },
      take: limit + 1, // 次ページの有無を判定するため +1
      ...(cursorParam && { cursor: { id: cursorParam }, skip: 1 }),
    });

    const hasMore = entries.length > limit;
    const items = hasMore ? entries.slice(0, limit) : entries;
    const nextCursor = hasMore ? items[items.length - 1]?.id : undefined;

    return successResponse({ items, nextCursor });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const body = await parseJsonBody(req);
    const parsed = createTimeEntrySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { taskId, goalId, startedAt, endedAt, interruptionReason, ...rest } = parsed.data;

    // startedAt < endedAt の整合性チェック
    if (new Date(startedAt) >= new Date(endedAt)) {
      return errorResponse("validation_error", "開始日時は終了日時より前である必要があります", 422);
    }

    // タスクの存在確認
    const task = await prisma.task.findUnique({
      where: { id: taskId, userId: user.id },
    });
    if (!task) return errorResponse("not_found", "タスクが見つかりません");

    // goalId が指定されている場合は存在確認
    if (goalId) {
      const goal = await prisma.goal.findUnique({
        where: { id: goalId, userId: user.id },
      });
      if (!goal) return errorResponse("not_found", "ゴールが見つかりません");
    }

    const entry = await prisma.timeEntry.create({
      data: {
        userId: user.id,
        taskId,
        goalId: goalId ?? null,
        startedAt: new Date(startedAt),
        endedAt: new Date(endedAt),
        interruptionReason: interruptionReason ?? null,
        ...rest,
      },
    });

    return successResponse(entry, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
