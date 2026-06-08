import { useEffect, useState } from "react";
import { toast } from "sonner";

import { signIn } from "@external/auth/client";

import { clearAuthSuccessToast, queueAuthSuccessToast } from "./authSuccessToast";

type Params = {
  successMessage: string;
  errorMessage: string;
};

type Result = {
  isGoogleLoading: boolean;
  handleGoogleSignIn: () => Promise<void>;
};

// Google OAuth はフルページ遷移する。ブラウザの戻る（bfcache 復元）で
// isGoogleLoading=true のまま凍結された画面が戻るため、pageshow で解除する。
export const useGoogleSignIn = ({ successMessage, errorMessage }: Params): Result => {
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent): void => {
      if (!event.persisted) return;
      setIsGoogleLoading(false);
      clearAuthSuccessToast();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  // 成功時はリダイレクト先で JS コンテキストが失われるため、
  // sessionStorage に成功 toast を積んでおき着地後に表示する。
  // 失敗時は errorCallbackURL でログイン画面へ戻し ?error= を toast 化する。
  const handleGoogleSignIn = async (): Promise<void> => {
    setIsGoogleLoading(true);
    queueAuthSuccessToast(successMessage);
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: "/tasks",
      errorCallbackURL: "/login",
    });
    if (error) {
      clearAuthSuccessToast();
      toast.error(errorMessage);
      setIsGoogleLoading(false);
    }
  };

  return { isGoogleLoading, handleGoogleSignIn };
};
