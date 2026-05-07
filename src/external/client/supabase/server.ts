import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { COOKIE_OPTIONS } from "@external/client/supabase/cookie-options";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, { ...COOKIE_OPTIONS, ...options }),
            );
          } catch {
            // Server Component からの呼び出し時は set できないため無視
          }
        },
      },
    },
  );
}
