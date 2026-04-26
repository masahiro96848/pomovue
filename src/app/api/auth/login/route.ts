import { NextResponse } from "next/server";

import { loginSchema } from "@external/dto/auth/auth.dto";
import { loginUser } from "@external/handler/auth/auth.server";

import { handleApiError, successResponse } from "@lib/api-response";

import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const input = loginSchema.parse(body);
    const user = await loginUser(input);

    return successResponse({ id: user.id, email: user.email });
  } catch (error) {
    if (error instanceof Error && "status" in error) {
      const status = (error as { status: number }).status;
      if (status === 400) {
        return NextResponse.json(
          {
            error: {
              code: "unauthorized",
              message: "メールアドレスまたはパスワードが正しくありません",
            },
          },
          { status: 401 },
        );
      }
    }
    return handleApiError(error);
  }
}
