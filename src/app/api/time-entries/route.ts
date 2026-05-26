import { PrismaClientKnownRequestError } from "@/generated/prisma/internal/prismaNamespace";
import { prisma } from "@external/client/db/prisma";
import { createTimeEntrySchema } from "@external/dto/time-entry/time-entry.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { isValidDateString, parseJsonBody } from "@lib/api-validation";
import { ensureWeeklyReviewSnapshot } from "@lib/weekly-review-snapshot";

const VALID_SESSION_TYPES = new Set(["pomodoro", "manual"]);
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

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

    // タイムゾーンオフセット（分）: クライアントの getTimezoneOffset() の値
    // 例: JST = -540（UTC+9 → -9*60）
    const tzOffset = searchParams.get("tzOffset");
    const offsetMinutes = tzOffset ? Number(tzOffset) : 0;

    const where: Record<string, unknown> = { userId: user.id };
    if (taskId) where.taskId = taskId;
    if (completed !== null) where.completed = completed === "true";
    if (sessionType) where.sessionType = sessionType;
    if (date) {
      const dayStart = new Date(`${date}T00:00:00Z`);
      dayStart.setMinutes(dayStart.getMinutes() + offsetMinutes);
      const dayEnd = new Date(`${date}T23:59:59.999Z`);
      dayEnd.setMinutes(dayEnd.getMinutes() + offsetMinutes);
      where.startedAt = { gte: dayStart, lte: dayEnd };
    } else if (startDate && endDate) {
      const rangeStart = new Date(`${startDate}T00:00:00Z`);
      rangeStart.setMinutes(rangeStart.getMinutes() + offsetMinutes);
      const rangeEnd = new Date(`${endDate}T23:59:59.999Z`);
      rangeEnd.setMinutes(rangeEnd.getMinutes() + offsetMinutes);
      where.startedAt = { gte: rangeStart, lte: rangeEnd };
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
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = createTimeEntrySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { taskId, startedAt, endedAt, interruptionReason, ...rest } = parsed.data;

    // startedAt < endedAt の整合性チェック
    if (new Date(startedAt) >= new Date(endedAt)) {
      return errorResponse("validation_error", "開始日時は終了日時より前である必要があります", 422);
    }

    // タスクの存在確認
    const task = await prisma.task.findUnique({
      where: { id: taskId, userId: user.id },
    });
    if (!task) return errorResponse("not_found", "タスクが見つかりません");

    try {
      const entry = await prisma.timeEntry.create({
        data: {
          userId: user.id,
          taskId,
          startedAt: new Date(startedAt),
          endedAt: new Date(endedAt),
          interruptionReason: interruptionReason ?? null,
          ...rest,
        },
      });

      if (entry.sessionType === "pomodoro" && entry.completed) {
        await ensureWeeklyReviewSnapshot(user.id, entry.startedAt);
      }

      return successResponse(entry, 201);
    } catch (error) {
      // ユニーク制約違反（二重記録防止）→ 既存レコードを返す
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        const existing = await prisma.timeEntry.findFirst({
          where: { userId: user.id, taskId, startedAt: new Date(startedAt) },
        });
        if (existing) return successResponse(existing, 200);
      }
      throw error;
    }
  } catch (error) {
    return handleApiError(error);
  }
}
