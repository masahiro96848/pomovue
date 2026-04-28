import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { updateGoalSchema } from "@external/dto/goal/goal.dto";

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

    const goal = await prisma.goal.findUnique({
      where: { id, userId: user.id },
    });
    if (!goal) return errorResponse("not_found", "ゴールが見つかりません");

    return successResponse(goal);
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

    const existing = await prisma.goal.findUnique({
      where: { id, userId: user.id },
    });
    if (!existing) return errorResponse("not_found", "ゴールが見つかりません");

    const body = await parseJsonBody(req);
    const parsed = updateGoalSchema.safeParse(body);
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

    const updated = await prisma.goal.update({
      where: { id, userId: user.id },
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

    const existing = await prisma.goal.findUnique({
      where: { id, userId: user.id },
    });
    if (!existing) return errorResponse("not_found", "ゴールが見つかりません");

    await prisma.goal.delete({ where: { id, userId: user.id } });

    return successResponse({ message: "ゴールを削除しました" });
  } catch (error) {
    return handleApiError(error);
  }
}
