import { prisma } from "@external/client/db/prisma";
import { createTaskSchema } from "@external/dto/task/task.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const { searchParams } = new URL(req.url);
    const goalId = searchParams.get("goalId");

    if (goalId) {
      const goal = await prisma.goal.findUnique({
        where: { id: goalId, userId: user.id },
      });
      if (!goal) return errorResponse("not_found", "ゴールが見つかりません");

      const tasks = await prisma.task.findMany({
        where: { goalId, userId: user.id },
        orderBy: { createdAt: "desc" },
      });

      const aggregates = await prisma.timeEntry.groupBy({
        by: ["taskId"],
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
          taskId: { in: tasks.map((t) => t.id) },
        },
        _count: { id: true },
        _sum: { durationMinutes: true },
      });
      const aggByTaskId = new Map(
        aggregates.map((a) => [
          a.taskId,
          { pomodoroCount: a._count.id, totalMinutes: a._sum.durationMinutes ?? 0 },
        ]),
      );

      const goalSlim = { id: goal.id, name: goal.name, color: goal.color };
      const enriched = tasks.map((t) => ({
        ...t,
        goal: goalSlim,
        pomodoroCount: aggByTaskId.get(t.id)?.pomodoroCount ?? 0,
        totalMinutes: aggByTaskId.get(t.id)?.totalMinutes ?? 0,
      }));

      return successResponse(enriched);
    }

    const tasks = await prisma.task.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(tasks);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const {
      goalId,
      title,
      description,
      priority,
      scheduledDate,
      scheduledStartTime,
      scheduledEndTime,
      estimatedPomodoros,
    } = parsed.data;

    if (goalId) {
      const goal = await prisma.goal.findUnique({
        where: { id: goalId, userId: user.id },
      });
      if (!goal) return errorResponse("not_found", "ゴールが見つかりません");
    }

    const task = await prisma.task.create({
      data: {
        userId: user.id,
        title,
        ...(goalId != null && { goalId }),
        ...(description != null && { description }),
        ...(priority != null && { priority }),
        ...(scheduledDate != null && { scheduledDate: new Date(scheduledDate) }),
        ...(scheduledStartTime != null && { scheduledStartTime: new Date(scheduledStartTime) }),
        ...(scheduledEndTime != null && { scheduledEndTime: new Date(scheduledEndTime) }),
        ...(estimatedPomodoros != null && { estimatedPomodoros }),
      },
    });

    return successResponse(task, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
