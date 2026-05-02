import { NextResponse } from "next/server";

import { createClient } from "@external/client/supabase/server";
import { ensurePublicUser } from "@external/handler/auth/auth.server";

import type { NextRequest } from "next/server";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.user) {
      return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
    }

    await ensurePublicUser(data.user.id, data.user.email ?? "");

    return NextResponse.redirect(`${origin}/tasks`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
  }
}
