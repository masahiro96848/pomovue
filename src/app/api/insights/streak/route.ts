import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { toDateString } from "@shared/lib/date";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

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
      daySet.add(toDateString(new Date(entry.startedAt)));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let currentStreak = 0;
    const checkDate = new Date(today);
    if (!daySet.has(toDateString(checkDate))) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while (daySet.has(toDateString(checkDate))) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    return successResponse({ currentStreak });
  } catch (error) {
    return handleApiError(error);
  }
}
