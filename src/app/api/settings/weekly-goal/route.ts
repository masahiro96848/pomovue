import { prisma } from "@external/client/db/prisma";
import { updateWeeklyGoalSchema } from "@external/dto/settings/settings.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";
import { getSundayUTC } from "@shared/lib/date";

export async function PATCH(req: Request) {
  try {
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = updateWeeklyGoalSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { weeklyPomodoroGoal, applyFrom } = parsed.data;
    const weekStart = getSundayUTC(new Date());

    if (applyFrom === "this_week") {
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { weeklyPomodoroGoal },
        });
        await tx.weeklyReview.upsert({
          where: {
            userId_weekStartDate: { userId: user.id, weekStartDate: weekStart },
          },
          create: {
            userId: user.id,
            weekStartDate: weekStart,
            goalSnapshot: weeklyPomodoroGoal,
          },
          update: {
            goalSnapshot: weeklyPomodoroGoal,
          },
        });
      });
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { weeklyPomodoroGoal },
      });
    }

    return successResponse({ weeklyPomodoroGoal, applyFrom });
  } catch (error) {
    return handleApiError(error);
  }
}
