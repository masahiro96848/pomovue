import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";
import { updateProfileSchema } from "@external/dto/settings/settings.dto";

import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) return errorResponse("not_found", "ユーザーが見つかりません");

    return successResponse({
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      timezone: dbUser.timezone,
      createdAt: dbUser.createdAt.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse("unauthorized", "認証が必要です");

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
