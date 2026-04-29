import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";

export async function GET() {
  try {
    const { user } = await requireAuth();

    const [totalPomodoros, completedTaskCount] = await Promise.all([
      prisma.timeEntry.count({
        where: {
          userId: user.id,
          sessionType: "pomodoro",
          completed: true,
        },
      }),
      prisma.task.count({
        where: {
          userId: user.id,
          status: "done",
        },
      }),
    ]);

    return successResponse({ totalPomodoros, completedTaskCount });
  } catch (error) {
    return handleApiError(error);
  }
}
