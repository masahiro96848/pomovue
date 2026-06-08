import { useEffect } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";

import { clearAuthSuccessToast, consumeAuthSuccessToast } from "./authSuccessToast";

// OAuth のフルページリダイレクト着地後に toast を一度だけ表示する。
// 失敗（errorCallbackURL の ?error=）はエラー toast、成功は積んでおいた toast。
export const AuthRedirectToast = (): null => {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.has("error")) {
      clearAuthSuccessToast();
      toast.error("Google 認証に失敗しました");
      const next = new URLSearchParams(searchParams);
      next.delete("error");
      setSearchParams(next, { replace: true });
      return;
    }

    const message = consumeAuthSuccessToast();
    if (message) toast.success(message);
    // 初回マウント時のみ実行する（searchParams を依存に入れると clean 後に再実行されてしまう）。
  }, []);

  return null;
};
