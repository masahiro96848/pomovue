import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { createMilestoneSchema } from "@external/dto/milestone/milestone.dto";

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
    if (!goalId) return errorResponse("validation_error", "goalId は必須です", 422);

    const goal = await prisma.goal.findUnique({
      where: { id: goalId, userId: user.id },
    });
    if (!goal) return errorResponse("not_found", "ゴールが見つかりません");

    const milestones = await prisma.milestone.findMany({
      where: { goalId },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(milestones);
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

    const body = (await parseJsonBody(req)) as Record<string, unknown>;
    const { goalId, ...rest } = body;
    if (typeof goalId !== "string" || !goalId) {
      return errorResponse("validation_error", "goalId は必須です", 422);
    }

    const goal = await prisma.goal.findUnique({
      where: { id: goalId, userId: user.id },
    });
    if (!goal) return errorResponse("not_found", "ゴールが見つかりません");

    const parsed = createMilestoneSchema.safeParse(rest);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { title, description, startDate, endDate } = parsed.data;
    const milestone = await prisma.milestone.create({
      data: {
        goalId,
        title,
        ...(description != null && { description }),
        ...(startDate != null && { startDate: new Date(startDate) }),
        ...(endDate != null && { endDate: new Date(endDate) }),
      },
    });

    return successResponse(milestone, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
