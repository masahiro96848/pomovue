---
description: カスタムフックと API ラッパー（api/）を実装するときのルール
globs:
  - "src/components/pages/**/hooks/**/*.ts"
  - "src/components/pages/**/api/**/*.ts"
---

# Hooks / API ラッパー開発ルール

@docs/development/state-and-hooks.md

## 大原則: hook は React state 管理が必要なときだけ

| あれば hook | なければ純粋関数で OK（api/ に置く）|
|---|---|
| TanStack Query を使う（`useQuery` / `useMutation`） | state なし、副作用なし |
| `useState` でローカル UI 状態を持つ | 関数を呼ぶだけ |
| 楽観的更新（`onMutate` + ロールバック） | 投げて結果待つだけ |
| `useContext` 利用 | context 不要 |
| クリーンアップが必要 | unmount に関係なし |

→ openapi-fetch を呼ぶだけの薄い関数は **hook ではなく純粋関数**として、操作配下の `api/`（例: `components/pages/goals/list/components/list/api/goals.ts`）に書く。

---

## ディレクトリ構成

api/ と hooks/ は **画面（domain）× 操作（list/create/update/delete）の単位**で凝集する。

```
src/components/pages/{domain}/{list|detail}/components/{op}/
├── api/                    # API ラッパー（純粋 async 関数。openapi-fetch 系）
│   └── {resource}.ts       # 例: list 操作の goals.ts に fetchGoals
├── hooks/                  # useQuery / useMutation でラップした hook
│   └── useGetGoals.ts
├── ui/                     # 表示部品（presenter が集約）
└── presenter.tsx           # UI 組み立て

# 共有
src/components/pages/{domain}/shared/
├── queryKeys.ts                         # queryKey Factory（{domain}Keys。リソース単位で一意）
├── hooks/                               # list/detail 共有 hook（任意）
└── ...                                  # 共有の型・部品（任意）
src/shared/lib/                          # 横断の純粋ユーティリティ（fetch しない。DOM API 禁止）
```

### ディレクトリの役割

| ディレクトリ | 役割 | 例 |
|---|---|---|
| `{op}/api/` | openapi-fetch を呼ぶ純粋 async 関数 + `throwApiError` | `fetchGoals`, `updateGoal`, `deleteTask` |
| `{op}/hooks/`（取得） | `useQuery` でラップした取得 hook | `useGetGoals`, `useGetInsights` |
| `{op}/hooks/`（更新） | `useMutation` でラップした更新 hook | `useCreateGoal`, `useToggleTaskStatus` |
| `{domain}/shared/queryKeys.ts` | queryKey Factory（`{domain}Keys`） | `goalKeys`, `taskKeys` |
| `{domain}/shared/` | list/detail 共有の型・部品・hook | - |
| `src/shared/lib/` | 横断の純粋ユーティリティ（fetch しない） | `date.ts`, `utils.ts` |

---

## 命名規則

### API ラッパー（`api/`）

動詞接頭辞で意図を明示する純粋関数。型は `api-spec/openapi.yaml` から生成されるため `API_ROUTES` 定数や手書き response 型は不要。

| 種別 | 接頭辞 | 例 |
|---|---|---|
| 取得 | `fetch` | `fetchGoals`, `fetchProfile` |
| 作成 | `create` | `createGoal`, `createTask` |
| 更新 | `update` | `updateGoal`, `updateWeeklyGoal` |
| upsert | `upsert` | `upsertWeeklyReview` |
| 削除 | `delete` | `deleteAccount`, `deleteTask` |

ファイル名はリソース名（`{resource}.ts`）。同じ操作配下で複数 API があれば 1 ファイル内に並べる。

### hook

| 種別 | 接頭辞 | 例 |
|---|---|---|
| データ取得（useQuery） | `useGet` | `useGetGoals`, `useGetInsights` |
| データ更新（useMutation） | `use` + 動詞 + ドメイン | `useCreateGoal`, `useToggleTaskStatus` |
| UI 状態管理 | `use` + 動詞/名詞 | `useModal`, `useFilter` |

---

## 利用パターン

### api/: openapi-fetch を呼ぶ純粋関数

```ts
// components/pages/goals/list/components/list/api/goals.ts
import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

export const fetchGoals = async (status?: "active" | "archived"): Promise<Goal[]> => {
  const { data, error } = await apiClient.GET("/api/goals", { params: { query: { status } } });
  if (error) throwApiError(error, "ゴールの取得に失敗しました");
  return data.data;
};

export const createGoal = async (input: { name: string; color?: string }): Promise<Goal> => {
  const { data, error } = await apiClient.POST("/api/goals", { body: input });
  if (error) throwApiError(error, "ゴールの作成に失敗しました");
  return data.data;
};
```

### queryKey: Factory で一元管理

queryKey は**リソース（domain）ごとに 1 つの Factory** に集約する（`components/pages/{domain}/shared/queryKeys.ts`）。文字列直書きは禁止。詳細は `docs/development/state-and-hooks.md` §2.4。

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

### query: useQuery でラップ

```ts
// components/pages/goals/list/components/list/hooks/useGetGoals.ts
import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoals } from "../api/goals";

export const useGetGoals = (status?: "active" | "archived") =>
  useQuery({ queryKey: goalKeys.list({ status }), queryFn: () => fetchGoals(status) });

// index.tsx（Container）で利用
const { data, isPending, isError } = useGetGoals(filter);
```

### 単純 mutation: useMutation でラップ（成功時に invalidate）

```ts
// components/pages/goals/list/components/create/hooks/useCreateGoal.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { createGoal } from "../api/goals";

export const useCreateGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGoal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.lists() }),
  });
};

// index.tsx（Container）で利用
const { mutateAsync, isPending } = useCreateGoal();
```

### 楽観的更新: onMutate / onError / onSettled

即時 UI 反応が必要なときのみ。手書きロールバックではなく TanStack Query の仕組みを使う（例は `docs/development/state-and-hooks.md` §3.2 参照）。

---

## API 関数のルール

- **1 関数 = 1 エンドポイント**、戻り値の型を必ず明示する
- エラーは `throwApiError`（`@external/api-client/error`）で統一（401 は自動リダイレクト）
- 型（input / response）は `api-spec/openapi.yaml` 生成型（`components["schemas"][...]`）を使う。手書きの response 型・`API_ROUTES` 定数は作らない
- 値変換（BigInt 等）は API 関数側で完結させる

---

## query / mutation 共通

- `queryKey` は**必ず Factory（`{domain}Keys`）経由**で指定する。文字列直書き（`["goals", status]` 等）は禁止
- 依存変数（filter / id）は Factory 関数の引数で渡し、key に必ず含める（例: `goalKeys.list({ status })`）
- mutation 成功時は関連 `queryKey` を `invalidateQueries` する。前方一致を使い `goalKeys.lists()`（一覧系）/ `goalKeys.all`（全体）で範囲を選ぶ
- データ更新後の再取得は `refetch()` ではなく **`invalidateQueries`** を使う（invalidate の方が対象を賢く絞れる）
- 跨ぎ invalidate は対象 domain の Factory を import してよい（queryKey は定数なので画面間 import 禁止の例外）
- 内部で fetch を直書きしない（必ず `api/` の純粋関数を呼ぶ。テスト容易性のため）

---

## テスト戦略

- **API ラッパー** (`api/{X}.ts`): 純粋関数として単体テスト（openapi-fetch / fetch をモック、正常系・エラー系をカバー）
- **hook**: 薄いラッパーなので基本不要。楽観的更新付きの複雑 mutation のみ、`QueryClientProvider` でラップしてテスト
- 詳細は `docs/development/testing.md` を参照
