import { useRouteError } from "react-router";

// 認証済みエリアの errorElement。loader / レンダリングで投げられた例外を捕捉する。
export const AppErrorBoundary = () => {
  const error = useRouteError();
  console.error(error);

  return (
    <div className="flex min-h-dvh items-center justify-center">
      <p className="text-lg">エラーが発生しました</p>
    </div>
  );
};
