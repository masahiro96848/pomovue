import { prisma } from "@external/client/db/prisma";
import { createPomodoroScheduleSchema } from "@external/dto/pomodoro-schedule/pomodoro-schedule.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function POST(req: Request) {
  try {
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = createPomodoroScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { taskId, notifyAt, sessionStart, fcmTokenId } = parsed.data;

    // タスクの存在確認
    const task = await prisma.task.findUnique({
      where: { id: taskId, userId: user.id },
    });
    if (!task) return errorResponse("not_found", "タスクが見つかりません");

    // 既存の未通知スケジュールを削除してから新規作成
    await prisma.pomodoroSchedule.deleteMany({
      where: { userId: user.id, notified: false },
    });

    const schedule = await prisma.pomodoroSchedule.create({
      data: {
        userId: user.id,
        taskId,
        notifyAt: new Date(notifyAt),
        sessionStart: new Date(sessionStart),
        fcmTokenId: fcmTokenId ?? null,
      },
    });

    return successResponse(schedule, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request) {
  try {
    const { user } = await requireAuth();

    // ユーザーの未通知スケジュールを全削除
    await prisma.pomodoroSchedule.deleteMany({
      where: { userId: user.id, notified: false },
    });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
