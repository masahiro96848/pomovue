import { prisma } from "@external/client/db/prisma";
import { updateProfileSchema } from "@external/dto/settings/settings.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function GET() {
  try {
    const { user } = await requireAuth();

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) return errorResponse("not_found", "ユーザーが見つかりません");

    return successResponse({
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      timezone: dbUser.timezone,
      weeklyPomodoroGoal: dbUser.weeklyPomodoroGoal,
      createdAt: dbUser.createdAt.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const { user, supabase } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    // Supabase user_metadata を更新
    await supabase.auth.updateUser({ data: { name: parsed.data.name } });

    // Prisma users テーブルを更新
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: parsed.data.name },
    });

    return successResponse({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      timezone: updated.timezone,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
