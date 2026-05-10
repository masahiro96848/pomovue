import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_OPTIONS } from "@external/client/supabase/cookie-options";
import { ensurePublicUser, isDeletedEmail } from "@external/handler/auth/auth.server";

import type { NextRequest } from "next/server";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
  }

  try {
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, { ...COOKIE_OPTIONS, ...options }),
            );
          },
        },
      },
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.user) {
      return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
    }

    // 退会済みメールアドレスのチェック（汎用エラーで返す：ユーザー列挙攻撃の防止）
    const email = data.user.email ?? "";
    if (await isDeletedEmail(email)) {
      return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
    }

    await ensurePublicUser(data.user.id, email);

    return NextResponse.redirect(`${origin}/tasks`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=oauth_exchange_failed`);
  }
}
