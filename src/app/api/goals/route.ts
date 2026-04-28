import { prisma } from "@external/client/db/prisma";
import { createGoalSchema, goalStatusSchema } from "@external/dto/goal/goal.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function GET(req: Request) {
  try {
    const { user } = await requireAuth();

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const status = statusParam ? goalStatusSchema.safeParse(statusParam) : null;

    const goals = await prisma.goal.findMany({
      where: {
        userId: user.id,
        ...(status?.success ? { status: status.data } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(goals);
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
