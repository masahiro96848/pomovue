import { prisma } from "@external/client/db/prisma";
import { updateTimeEntrySchema } from "@external/dto/time-entry/time-entry.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireAuth();
    const { id } = await params;

    const body = await parseJsonBody(req);
    const parsed = updateTimeEntrySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const existing = await prisma.timeEntry.findUnique({
      where: { id, userId: user.id },
    });
    if (!existing) return errorResponse("not_found", "タイムエントリが見つかりません");

    const entry = await prisma.timeEntry.update({
      where: { id },
      data: { focusLevel: parsed.data.focusLevel },
    });

    return successResponse(entry);
  } catch (error) {
    return handleApiError(error);
  }
}
