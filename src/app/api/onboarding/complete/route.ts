import { prisma } from "@external/client/db/prisma";
import { completeOnboardingSchema } from "@external/dto/onboarding/onboarding.dto";

import { requireAuth } from "@lib/api-auth";
import { errorResponse, handleApiError, successResponse } from "@lib/api-response";
import { parseJsonBody } from "@lib/api-validation";
import { computeEndDate } from "@shared/lib/onboarding-duration";

export async function POST(req: Request) {
  try {
    const { user, supabase } = await requireAuth();

    const body = await parseJsonBody(req);
    const parsed = completeOnboardingSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "入力内容に誤りがあります", 422);
    }

    const { usagePurpose, weeklyPomodoroGoal, goal } = parsed.data;

    await prisma.$transaction(async (tx) => {
      // User の更新（onboardedAt は必ずセット、他はあれば更新）
      await tx.user.update({
        where: { id: user.id },
        data: {
          ...(usagePurpose !== undefined && { usagePurpose }),
          ...(weeklyPomodoroGoal !== undefined && { weeklyPomodoroGoal }),
          onboardedAt: new Date(),
        },
      });

      // Goal の作成（指定があれば）
      if (goal) {
        const startDate = new Date();
        const endDate = computeEndDate(startDate, goal.duration);
        await tx.goal.create({
          data: {
            userId: user.id,
            name: goal.name,
            color: goal.color,
            startDate,
            endDate,
          },
        });
      }
    });

    // middleware からゼロコストで参照するため Supabase Auth の user_metadata にも反映する。
    // public.users.onboardedAt が正規データ、こちらは高速判定用のキャッシュ。
    await supabase.auth.updateUser({ data: { pmv_onboarded: true } });

    // enableNotification はクライアント側で registerPushSubscription を呼ぶため、ここでは何もしない
    return successResponse({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
