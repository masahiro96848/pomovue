import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

import { COOKIE_OPTIONS } from "@external/client/supabase/cookie-options";

import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/", "/terms", "/privacy"];
const GUEST_PATHS = ["/login", "/signup"];
const ONBOARDING_PATH = "/onboarding";

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Server Component から現在のパスを参照できるようヘッダを注入
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  let supabaseResponse = NextResponse.next({ request: { headers: requestHeaders } });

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
          supabaseResponse = NextResponse.next({ request: { headers: requestHeaders } });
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
  const isOnboardingPath = pathname.startsWith(ONBOARDING_PATH);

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

  // onboardedAt は user_metadata.pmv_onboarded をキャッシュとして参照する。
  // 完了 API と auth.users へのバックフィルマイグレーションでセットされる。
  // 追加の DB クエリは発生しない（getUser のレスポンスに同梱されている）。
  if (user) {
    const isOnboarded = user.user_metadata?.pmv_onboarded === true;

    // 未完了 + 通常ページ → /onboarding へ
    if (!isOnboarded && !isOnboardingPath) {
      const url = request.nextUrl.clone();
      url.pathname = "/onboarding";
      return NextResponse.redirect(url);
    }

    // 完了済 + /onboarding 訪問 → /tasks へ
    if (isOnboarded && isOnboardingPath) {
      const url = request.nextUrl.clone();
      url.pathname = "/tasks";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
