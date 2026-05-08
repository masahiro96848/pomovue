import { updateSession } from "@external/client/supabase/middleware";
import { checkRateLimit } from "@lib/rate-limit";

import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const rateLimitResponse = checkRateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!monitoring|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|json|js|wav)$).*)",
  ],
};
