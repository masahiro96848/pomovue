import { prisma } from "@external/client/db/prisma";
import {
  createFcmTokenSchema,
  deleteFcmTokenSchema,
} from "@external/dto/push-subscription/push-subscription.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";

export async function POST(req: Request) {
  try {
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = createFcmTokenSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { token, userAgent } = parsed.data;

    const fcmToken = await prisma.fcmToken.upsert({
      where: {
        userId_token: { userId: user.id, token },
      },
      update: { userAgent },
      create: {
        userId: user.id,
        token,
        userAgent,
      },
    });

    return successResponse(fcmToken, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const { user } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = deleteFcmTokenSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    await prisma.fcmToken.deleteMany({
      where: { userId: user.id, token: parsed.data.token },
    });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
