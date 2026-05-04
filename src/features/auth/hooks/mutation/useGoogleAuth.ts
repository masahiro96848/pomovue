"use client";

import { useCallback } from "react";

import { createClient } from "@external/client/supabase/client";

export const useGoogleAuth = (): { execute: () => Promise<void> } => {
  const execute = useCallback(async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/callback`,
      },
    });
    if (error) throw error;
  }, []);

  return { execute };
};
