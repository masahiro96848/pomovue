# 状態管理・カスタムフック設計

**更新日**: 2026-05-31
**対象スタック**: Vite + React Router v7（Library mode）+ TanStack Query + openapi-fetch

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの状態管理・データ取得・フック設計を定義する。Web は **Vite + React Router v7（SPA / CSR）** で動くため、旧スタック（Next.js / SSR）で必要だったハイドレーション考慮は不要になる。ルーティング・画面構成は [screens.md](./screens.md) を参照。

---

## 1. 状態管理の方針

| 優先順位 | 手段 | 対象 |
|---------|------|------|
| 1 | `useState` | ページ・コンポーネント内のローカル UI 状態 |
| 2 | **TanStack Query** | サーバー状態（API データの取得・キャッシュ・更新） |
| 3 | React Context | 認証セッションなど、アプリ全体で参照する状態 |

- **サーバー状態は TanStack Query に集約**する。自前の `useState + useEffect` でのデータ取得は行わない
- グローバル状態管理ライブラリ（Redux / Zustand）は引き続き使用しない
- `useState` には常に型パラメータを明示（`useState<string>("")`）、フックの戻り値型も明示する

---

## 2. データ取得（TanStack Query + openapi-fetch）

### 2.1 セットアップ

```tsx
// src/main.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

// <QueryClientProvider client={queryClient}> でアプリをラップ
```

### 2.2 API クライアント（openapi-fetch）

API の型は `api-spec/openapi.yaml` から `openapi-typescript` で生成し、`openapi-fetch` で呼ぶ（[openapi-workflow.md](./openapi-workflow.md) 参照）。

```ts
// src/external/api-client/client.ts
import createClient from "openapi-fetch";
import type { paths } from "./generated/types";

export const apiClient = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:8788",
  credentials: "include", // Cookie 送信（Web）
});
```

### 2.3 API ラッパー（`{op}/api/`）

openapi-fetch を呼ぶ薄い純粋関数を、操作配下の `api/{resource}.ts`（例: `components/pages/goals/list/components/list/api/goals.ts`）に集約する。型は仕様から生成されるため、`API_ROUTES` 定数や手書きの response 型は不要。

```ts
// components/pages/goals/list/components/list/api/goals.ts
import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

export const fetchGoals = async (status?: "active" | "archived"): Promise<Goal[]> => {
  const { data, error } = await apiClient.GET("/api/goals", {
    params: { query: { status } },
  });
  if (error) throwApiError(error, "ゴールの取得に失敗しました");
  return data.data;
};

export const createGoal = async (input: { name: string; color?: string }): Promise<Goal> => {
  const { data, error } = await apiClient.POST("/api/goals", { body: input });
  if (error) throwApiError(error, "ゴールの作成に失敗しました");
  return data.data;
};
```

- 1 関数 = 1 エンドポイント、戻り値型を明示
- エラーは `throwApiError` で統一（401 は自動リダイレクト）
- 命名: 取得 `fetch` / 作成 `create` / 更新 `update` / 削除 `delete` / upsert `upsert`

### 2.4 queryKey の管理（Query Key Factory）

queryKey は**キャッシュの識別子**。重複すると別物のデータが混同され「取得できない・古いデータが表示される」バグになるため、**リソース単位で一意**に保つことが最重要。文字列を hook やコンポーネントに直書きせず、**リソース（domain）ごとに 1 つの Factory** に集約する。

- **置き場**: `components/pages/{domain}/shared/queryKeys.ts`（list/detail で共有する関心なので domain の `shared/`）
- **命名**: `{domain}Keys`（`goalKeys` / `taskKeys` / `insightKeys`）。`as const` で型を固定する
- **構造は REST 設計に対応**させ、`all → lists → list(filters) → details → detail(id)` と階層化する（tkdodo "Effective React Query Keys" 準拠）

```ts
// components/pages/goals/shared/queryKeys.ts
export const goalKeys = {
  all: ["goals"] as const,
  lists: () => [...goalKeys.all, "list"] as const,
  list: (filters: { status?: "active" | "archived" }) =>
    [...goalKeys.lists(), filters] as const,
  details: () => [...goalKeys.all, "detail"] as const,
  detail: (id: string) => [...goalKeys.details(), id] as const,
} as const;
```

| エンドポイント | Factory | 生成される queryKey |
|---|---|---|
| `GET /api/goals` | `goalKeys.lists()` | `["goals", "list"]` |
| `GET /api/goals?status=` | `goalKeys.list({ status })` | `["goals", "list", { status }]` |
| `GET /api/goals/:id` | `goalKeys.detail(id)` | `["goals", "detail", id]` |

- **依存変数（filter / id 等）は必ず key に含める** — 値が変われば自動で別キャッシュ＆再取得になる
- **前方一致を意識した階層**にする → invalidate で `goalKeys.lists()` を渡すと一覧系をまとめて無効化できる（§3）
- id は uuid 文字列なので `detail(id: string)`
- **文字列直書き禁止**。`queryKey` / `invalidateQueries` / `setQueryData` など queryKey を渡す箇所はすべて Factory 経由にする

> **跨ぎ invalidate**（例: タスク更新 → insights を無効化）では、対象 domain の Factory（`insightKeys` 等）を `@/components/pages/insights/shared/queryKeys` から import してよい。queryKey は純粋な定数のため、**画面（domain）間 import 禁止ルールの例外**として扱う。

### 2.5 query hook（`{op}/hooks/`）

`useQuery` を薄くラップする。`queryKey` は **Factory（§2.4）から取得**し、同じ操作配下の `api/` を import する。

```ts
// components/pages/goals/list/components/list/hooks/useGetGoals.ts
import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoals } from "../api/goals";

export const useGetGoals = (status?: "active" | "archived") =>
  useQuery({
    queryKey: goalKeys.list({ status }),
    queryFn: () => fetchGoals(status),
  });
```

```tsx
// index.tsx（Container）で利用
const { data, isPending, isError } = useGetGoals(filter);
```

> v5 では初回ロード（データ未取得）の判定は `isPending` を使う（旧 `isLoading`）。`isLoading` は v5 では `isPending && isFetching` の派生で、**初回かつ実際に取得中**のときだけ true になる。バックグラウンド再取得中かを見たいときは `isFetching` を使う。

---

## 3. データ更新（useMutation）

### 3.1 単純 mutation

`useMutation` でラップし、成功時に関連クエリを invalidate する。

```ts
// components/pages/goals/list/components/create/hooks/useCreateGoal.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { createGoal } from "../api/goals";

export const useCreateGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGoal,
    // 前方一致で list 系（goalKeys.list(...) 含む）をまとめて無効化
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.lists() }),
  });
};
```

```tsx
const { mutateAsync, isPending } = useCreateGoal();

const handleCreate = async (input: CreateGoalInput) => {
  try {
    await mutateAsync(input);
    toast.success("作成しました");
  } catch (e) {
    showErrorToast(e);
  }
};
```

### 3.2 楽観的更新（optimistic update）

即時 UI 反応が必要な場合は `onMutate` / `onError` / `onSettled` で実装する。旧スタックの手書きロールバックは TanStack Query の仕組みに置き換える。

```ts
// components/pages/tasks/list/components/toggle-status/hooks/useToggleTaskStatus.ts
import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

export const useToggleTaskStatus = () => {
  const queryClient = useQueryClient();
  const listKey = taskKeys.lists();
  return useMutation({
    mutationFn: toggleTaskStatus,
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Task[]>(listKey);
      queryClient.setQueryData<Task[]>(listKey, (old) =>
        (old ?? []).map((t) => (t.id === vars.id ? { ...t, status: vars.status } : t)),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(listKey, ctx.previous);
      toast.error("更新に失敗しました");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKey }),
  });
};
```

> `cancelQueries` / `getQueryData` / `setQueryData` は**完全一致**で対象を指すため、楽観的更新では対象クエリと**同じ Factory 呼び出し**（ここでは `taskKeys.lists()`）を使うこと。フィルタ付き一覧を直接書き換える場合は `taskKeys.list(filters)` を使う。

---

## 4. フックの設計原則

### 4.1 配置と命名

| 種別 | 配置 | 命名 | 例 |
|------|------|------|-----|
| データ取得（useQuery ラッパー） | `{op}/hooks/` | `useGet*` | `useGetGoals` |
| データ更新（useMutation ラッパー） | `{op}/hooks/` | `use` + 動詞 + ドメイン | `useCreateGoal`, `useToggleTaskStatus` |
| UI 状態管理 | `{op}/hooks/` | `use` + 動詞/名詞 | `useModal`, `useFilter` |
| 画面内共有フック | `components/pages/{domain}/shared/hooks/` | 同上 | — |
| 汎用フック（横断） | `src/shared/hooks/` | — | `useDebounce` |

### 4.2 持たせるもの・持たせないもの

| 持たせる | 持たせない |
|---------|-----------|
| TanStack Query の query/mutation のラップ | JSX・レンダリングロジック |
| UI 状態（モーダル開閉・フィルタ等） | スタイル・クラス名 / DOM 直接操作 |
| コールバック関数の定義 | fetch を直書き（→ `api/` の純粋関数へ） |

---

## 5. Context（認証など）

ページをまたいで参照する状態（認証セッション等）は Context で配信する。型定義 + Context 作成と Provider 本体をファイル分割する。

```
shared/providers/
├── AuthContext.ts        # createContext + 型 export
└── AuthProvider.tsx      # Better Auth セッションを取得して配信
```

- 認証セッションは Better Auth から取得（[auth.md](./auth.md) 参照）
- Context に入れるのは「URL に乗せるほどではないが全体参照する」状態のみ。サーバーデータは TanStack Query に置く

---

## 6. useEffect のガイド（SPA 前提）

データ取得は TanStack Query が担うため、**useEffect でのデータ取得は書かない**。useEffect は「React と外部システム（DOM / タイマー / subscription）の同期」のときだけ使う。

| useEffect を使わない | 代わりに |
|---|---|
| API データ取得 | TanStack Query の `useQuery` |
| props / state から別の値を計算 | 描画時に計算 or `useMemo` |
| イベントに応じた state 更新 | イベントハンドラ内で直接 `setState` |
| props から state を導出 | 描画時に計算 |

### 使ってよい例: DOM イベント購読

```ts
useEffect(() => {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}, [onClose]);
```

ESLint の `react-hooks/exhaustive-deps` は有効。依存配列に参照値を漏れなく入れ、`eslint-disable` で抑えない。クリーンアップ（購読解除・タイマー解除・`AbortController.abort()`）を忘れない。

> SPA 化により、旧スタックで問題だった「`useState` 初期化関数での localStorage 読み → ハイドレーション不整合」は発生しなくなる。それでも初期化関数での副作用は避け、localStorage 読み込みは `useEffect` か TanStack Query 経由で行う。

---

## 7. オンボーディング状態の保存と参照

「DB が真実、localStorage はキャッシュ」のパターンで管理する。

| データ | 保存先 | 理由 |
|--------|--------|------|
| セットアップ完了日時 | `DB: user.onboardingCompletedAt` | ルートガード判定に必要 |
| dismiss / seen 状態 | `DB: user.onboardingMeta (JSON)` | デバイス横断で一貫 |
| 上記のキャッシュ | `localStorage: pomovue:onboarding:meta` | API 待ちなしの即時 UI 判定 |
| チェックリスト進捗 | サーバーサイド計算（保存しない） | 実績から自動判定 |

- `onboardingMeta` の取得は TanStack Query（`useGetOnboardingStatus`）。localStorage はフォールバックキャッシュ
- バナー dismiss は localStorage を即更新 → `PATCH /api/settings/profile` を mutation で非同期送信（楽観的更新、失敗時はロールバックせず次回サーバー値で上書き）

### ルートガード（React Router）

リダイレクト判定は React Router の `loader` / ガードコンポーネントで行う（[screens.md](./screens.md) 参照）。

```ts
// 認証付きルートの loader でオンボーディング状態を確認
export const authedLoader = async () => {
  const status = await fetchOnboardingStatus();
  if (!status.onboardingCompletedAt) throw redirect("/onboarding");
  return status;
};
```

---

## 関連ドキュメント

- [screens.md](./screens.md) — React Router の routing 構造・ルートガード
- [api-routes.md](./api-routes.md) — API エンドポイント・レスポンス形式
- [openapi-workflow.md](./openapi-workflow.md) — 型生成・openapi-fetch
- [coding-standards.md](./coding-standards.md) — 命名規則・コーディング規約
