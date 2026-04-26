import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { createTimeEntrySchema } from "@external/dto/time-entry/time-entry.dto";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";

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

    const where: Record<string, unknown> = { userId: user.id };
    if (taskId) where.taskId = taskId;
    if (completed !== null) where.completed = completed === "true";
    if (sessionType) where.sessionType = sessionType;
    if (date) {
      const dayStart = new Date(`${date}T00:00:00`);
      const dayEnd = new Date(`${date}T23:59:59.999`);
      where.startedAt = { gte: dayStart, lte: dayEnd };
    } else if (startDate && endDate) {
      where.startedAt = {
        gte: new Date(`${startDate}T00:00:00`),
        lte: new Date(`${endDate}T23:59:59.999`),
      };
    }

    const entries = await prisma.timeEntry.findMany({
      where,
      orderBy: { startedAt: "desc" },
      take: 100,
    });

    return successResponse(entries);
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

    const body = await req.json();
    const parsed = createTimeEntrySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { taskId, goalId, startedAt, endedAt, interruptionReason, ...rest } = parsed.data;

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
