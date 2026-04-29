import { NextResponse } from "next/server";

import { signupRequestSchema } from "@external/dto/auth/auth.dto";
import { signupUser } from "@external/handler/auth/auth.server";

import { handleApiError, successResponse } from "@lib/api-response";

import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const input = signupRequestSchema.parse(body);
    const user = await signupUser(input);

    return successResponse({ id: user?.id, email: user?.email }, 201);
  } catch (error) {
    if (error instanceof Error && "status" in error) {
      const status = (error as { status: number }).status;
      if (status === 422 || status === 400) {
        return NextResponse.json(
          {
            error: {
              code: "bad_request",
              message: "登録できませんでした。入力内容を確認してください",
            },
          },
          { status: 400 },
        );
      }
    }
    return handleApiError(error);
  }
}
