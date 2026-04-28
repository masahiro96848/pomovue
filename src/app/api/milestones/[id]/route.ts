import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { updateMilestoneSchema } from "@external/dto/milestone/milestone.dto";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const { id } = await params;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: { goal: { select: { userId: true } } },
    });
    if (!milestone || milestone.goal.userId !== user.id) {
      return errorResponse("not_found", "マイルストーンが見つかりません");
    }

    return successResponse(milestone);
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

    const existing = await prisma.milestone.findUnique({
      where: { id },
      include: { goal: { select: { userId: true } } },
    });
    if (!existing || existing.goal.userId !== user.id) {
      return errorResponse("not_found", "マイルストーンが見つかりません");
    }

    const body = await parseJsonBody(req);
    const parsed = updateMilestoneSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const dateFields = new Set(["startDate", "endDate"]);
    const updateData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updateData[key] =
          dateFields.has(key) && typeof value === "string" ? new Date(value) : value;
      }
    }

    const updated = await prisma.milestone.update({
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

    const existing = await prisma.milestone.findUnique({
      where: { id },
      include: { goal: { select: { userId: true } } },
    });
    if (!existing || existing.goal.userId !== user.id) {
      return errorResponse("not_found", "マイルストーンが見つかりません");
    }

    // 未完了タスクがある場合は削除をブロック
    const pendingTaskCount = await prisma.task.count({
      where: { milestoneId: id, status: { not: "done" } },
    });
    if (pendingTaskCount > 0) {
      return errorResponse(
        "conflict",
        `未完了のタスクが${pendingTaskCount}件あります。先にタスクを完了または移動してください`,
      );
    }

    await prisma.milestone.delete({ where: { id } });

    return successResponse({ message: "マイルストーンを削除しました" });
  } catch (error) {
    return handleApiError(error);
  }
}
