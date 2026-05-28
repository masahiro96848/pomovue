import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { user } = await requireAuth();
    const { id } = await params;

    const task = await prisma.task.findUnique({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!task) return errorResponse("not_found", "タスクが見つかりません");

    const entries = await prisma.timeEntry.findMany({
      where: { taskId: id, userId: user.id },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        startedAt: true,
        endedAt: true,
        durationMinutes: true,
        sessionType: true,
        completed: true,
        focusLevel: true,
        interruptionReason: true,
      },
    });

    return successResponse(entries);
  } catch (error) {
    return handleApiError(error);
  }
}
