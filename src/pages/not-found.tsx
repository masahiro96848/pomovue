import { Link } from "react-router";

export const NotFoundPage = () => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
    <p className="text-lg">ページが見つかりません</p>
    <Link to="/" className="underline">
      ホームへ戻る
    </Link>
  </div>
);
