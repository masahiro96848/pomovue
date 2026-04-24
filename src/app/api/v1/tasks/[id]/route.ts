import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { prisma } from "@lib/prisma";
import { createClient } from "@lib/supabase/server";

import { updateTaskSchema } from "@schemas/task";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { id } = await params;

    const task = await prisma.task.findUnique({
      where: { id, userId: user.id },
    });
    if (!task) return errorResponse("not_found", "タスクが見つかりません");

    return successResponse(task);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { id } = await params;

    const existing = await prisma.task.findUnique({
      where: { id, userId: user.id },
    });
    if (!existing) return errorResponse("not_found", "タスクが見つかりません");

    const body = await req.json();
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const dateFields = new Set(["deadline", "scheduledDate"]);
    const datetimeFields = new Set(["addedToTodayAt", "scheduledStartTime", "scheduledEndTime"]);
    const updateData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        if (value === null) {
          updateData[key] = null;
        } else if (dateFields.has(key) && typeof value === "string") {
          updateData[key] = new Date(value);
        } else if (datetimeFields.has(key) && typeof value === "string") {
          updateData[key] = new Date(value);
        } else {
          updateData[key] = value;
        }
      }
    }

    // ステータスが done に変更された場合 completedAt を設定
    if (parsed.data.status === "done" && existing.status !== "done") {
      updateData.completedAt = new Date();
    } else if (parsed.data.status && parsed.data.status !== "done" && existing.status === "done") {
      updateData.completedAt = null;
    }

    const updated = await prisma.task.update({
      where: { id },
      data: updateData,
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { id } = await params;

    const existing = await prisma.task.findUnique({
      where: { id, userId: user.id },
    });
    if (!existing) return errorResponse("not_found", "タスクが見つかりません");

    await prisma.task.delete({ where: { id } });

    return successResponse({ message: "タスクを削除しました" });
  } catch (error) {
    return handleApiError(error);
  }
}
