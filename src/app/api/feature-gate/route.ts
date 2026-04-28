import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";

export async function GET() {
  try {
    const { user } = await requireAuth();

    const totalPomodoros = await prisma.timeEntry.count({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
      },
    });

    return successResponse({ totalPomodoros });
  } catch (error) {
    return handleApiError(error);
  }
}
