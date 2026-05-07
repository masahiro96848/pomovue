import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

import { COOKIE_OPTIONS } from "@external/client/supabase/cookie-options";

import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/", "/terms", "/privacy"];
const GUEST_PATHS = ["/login", "/signup"];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const pathname = request.nextUrl.pathname;
  const isApiRoute = pathname.startsWith("/api/");
  const isPublicPath = PUBLIC_PATHS.includes(pathname);

  // 公開パスと API Route は認証チェック不要（Cookie リフレッシュのみ）
  if (isPublicPath || isApiRoute) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, { ...COOKIE_OPTIONS, ...options }),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isGuestPath = GUEST_PATHS.includes(pathname);

  // 未認証ユーザーが保護ページにアクセス → ログインへ
  if (!user && !isGuestPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 認証済みユーザーがゲスト専用ページにアクセス → タスク画面へ
  if (user && isGuestPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/tasks";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
