import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import type { ReactNode } from "react";

export const QueryProvider = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState<QueryClient>(
    () =>
      new QueryClient({
        // refetchOnWindowFocus は既定 ON だが、タブ復帰のたびに全アクティブクエリ（Today の
        // tasks/streak/weekly-goal/goals 等）が一斉再取得され DB 読み取りが増えるため無効化する。
        // 更新後の鮮度は各 mutation の invalidateQueries で担保する。
        defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
