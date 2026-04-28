import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";
import { toDateStringUTC } from "@shared/lib/date";

export async function GET() {
  try {
    const { user } = await requireAuth();

    const timeEntries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        sessionType: "pomodoro",
        completed: true,
      },
      select: { startedAt: true },
      orderBy: { startedAt: "asc" },
    });

    const daySet = new Set<string>();
    for (const entry of timeEntries) {
      daySet.add(toDateStringUTC(new Date(entry.startedAt)));
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    let currentStreak = 0;
    const checkDate = new Date(today);
    if (!daySet.has(toDateStringUTC(checkDate))) {
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }
    while (daySet.has(toDateStringUTC(checkDate))) {
      currentStreak++;
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    }

    return successResponse({ currentStreak });
  } catch (error) {
    return handleApiError(error);
  }
}
