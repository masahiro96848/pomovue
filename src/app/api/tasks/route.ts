import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { createTaskSchema } from "@external/dto/task/task.dto";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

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

      return successResponse(tasks);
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
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const body = await parseJsonBody(req);
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { goalId, milestoneId, title, description, priority, category, deadline, scheduledDate } =
      parsed.data;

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
        ...(milestoneId != null && { milestoneId }),
        ...(description != null && { description }),
        ...(priority != null && { priority }),
        ...(category != null && { category }),
        ...(deadline != null && { deadline: new Date(deadline) }),
        ...(scheduledDate != null && { scheduledDate: new Date(scheduledDate) }),
      },
    });

    return successResponse(task, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
