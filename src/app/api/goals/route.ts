import { prisma } from "@external/client/db/prisma";
import { createGoalSchema, goalStatusSchema } from "@external/dto/goal/goal.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";
import { getMondayJST } from "@shared/lib/date";

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const status = statusParam ? goalStatusSchema.safeParse(statusParam) : null;
    const withStats = searchParams.get("withStats") === "1";

    const goals = await prisma.goal.findMany({
      where: {
        userId: user.id,
        ...(status?.success ? { status: status.data } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    if (!withStats) {
      return successResponse(goals);
    }

    // 今週範囲 (JST 月曜〜次月曜)
    const weekStart = getMondayJST(new Date());
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const goalsWithStats = await Promise.all(
      goals.map(async (goal) => {
        const [weeklyCount, cumulative, todoCount] = await Promise.all([
          prisma.timeEntry.count({
            where: {
              userId: user.id,
              sessionType: "pomodoro",
              completed: true,
              task: { goalId: goal.id },
              startedAt: { gte: weekStart, lt: weekEnd },
            },
          }),
          prisma.timeEntry.aggregate({
            _count: { id: true },
            _sum: { durationMinutes: true },
            where: {
              userId: user.id,
              sessionType: "pomodoro",
              completed: true,
              task: { goalId: goal.id },
            },
          }),
          prisma.task.count({
            where: { userId: user.id, goalId: goal.id, status: { not: "done" } },
          }),
        ]);

        return {
          ...goal,
          stats: {
            weeklyPomodoroCount: weeklyCount,
            cumulativePomodoroCount: cumulative._count.id,
            cumulativeWorkMinutes: cumulative._sum.durationMinutes ?? 0,
            todoTaskCount: todoCount,
          },
        };
      }),
    );

    return successResponse(goalsWithStats);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { name, description, color, startDate, endDate } = parsed.data;
    const goal = await prisma.goal.create({
      data: {
        userId: user.id,
        name,
        ...(description != null && { description }),
        ...(color != null && { color }),
        ...(startDate != null && { startDate: new Date(startDate) }),
        ...(endDate != null && { endDate: new Date(endDate) }),
      },
    });

    return successResponse(goal, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
