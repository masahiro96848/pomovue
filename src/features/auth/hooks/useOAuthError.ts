"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

export const useOAuthError = () => {
  const searchParams = useSearchParams();
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current) return;
    const error = searchParams.get("error");
    if (error === "oauth_failed") {
      shown.current = true;
      toast.error("Google ログインに失敗しました。もう一度お試しください。");
    }
  }, [searchParams]);
};
