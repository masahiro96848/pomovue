---
description: カスタムフックと API ラッパー（api/）を実装するときのルール
globs:
  - "src/features/**/hooks/**/*.ts"
  - "src/features/**/api/**/*.ts"
---

# Hooks / API ラッパー開発ルール

@docs/development/state-and-hooks.md

## 大原則: hook は React state 管理が必要なときだけ

| あれば hook | なければ純粋関数で OK（api/ に置く）|
|---|---|
| React state を持つ（`useState`） | state なし、副作用なし |
| `useEffect` で side effect 管理 | 関数呼び出すだけ |
| 楽観的更新 + ロールバック | 投げて結果待つだけ |
| `useContext` 利用 | context 不要 |
| クリーンアップが必要 | unmount に関係なし |

→ 単純な `fetch + throwApiError` だけの mutation は **hook ではなく純粋関数**として `features/{X}/api/{X}.ts` に書く。

---

## ディレクトリ構成

```
src/features/{feature}/
├── api/                    # API ラッパー（純粋 async 関数。fetch 系）
│   └── {feature}.ts        # 例: insights.ts に fetchInsights / fetchStreak
├── hooks/
│   ├── query/              # useQuery 経由のデータ取得 hook（state を持つ）
│   └── mutation/           # state を持つ複雑 mutation のみ（楽観的更新 + ロールバック等）
├── lib/                    # 純粋ユーティリティ（API ラッパー以外。任意）
│   └── *.ts                # 例: localStorage ヘルパー、計算関数
├── components/
├── types/
├── list/                   # 一覧画面専用（任意）
└── detail/                 # 詳細画面専用（任意）
```

### ディレクトリの役割

| ディレクトリ | 役割 | 例 |
|---|---|---|
| `api/` | API ラッパー（純粋 async 関数）。fetch + parse + throwApiError | `fetchInsights`, `updateGoal`, `deleteTask` |
| `hooks/query/` | `useQuery` でラップした取得 hook | `useGetInsights`, `useGetGoals` |
| `hooks/mutation/` | state 管理が必要な複雑 mutation | `useTaskMutations`（楽観的更新付き） |
| `lib/` | 純粋ユーティリティ（fetch しない） | `pomodoro-storage.ts` |
| `types/` | 型定義 | `insights.ts` |

---

## 命名規則

### API ラッパー（`api/`）

動詞接頭辞で意図を明示する純粋関数:

| 種別 | 接頭辞 | 例 |
|---|---|---|
| 取得 | `fetch` | `fetchInsights`, `fetchProfile` |
| 作成 | `create` | `createGoal`, `createTask` |
| 更新 | `update` | `updateGoal`, `updateWeeklyGoal` |
| upsert | `upsert` | `upsertWeeklyReview` |
| 削除 | `delete` | `deleteAccount`, `deleteTask` |

ファイル名はリソース名（`{feature}.ts`）。複数 API があれば 1 ファイル内に並べる。

### hook

| 種別 | 接頭辞 | 例 |
|---|---|---|
| データ取得 | `useGet` | `useGetGoals`, `useGetInsights` |
| 複雑 mutation | `use` + ドメイン | `useTaskMutations`（コントローラ的） |
| UI 状態管理 | `use` + 動詞/名詞 | `useModal`, `useFilter` |

---

## 利用パターン

### query: hook 経由

```ts
// features/insights/api/insights.ts
export const fetchInsights = async (): Promise<InsightsData> => { /* fetch */ };

// features/insights/hooks/query/useGetInsights.ts
import { fetchInsights } from "../../api/insights";

export const useGetInsights = () => {
  const fetcher = useCallback(() => fetchInsights(), []);
  return useQuery<InsightsData | null>({ fetcher, initialData: null });
};

// Container で利用
const { data, isLoading, refetch } = useGetInsights();
```

### 単純 mutation: 純粋関数を直接呼ぶ

```ts
// features/settings/api/settings.ts
export const updateProfile = async (input): Promise<void> => { /* fetch */ };

// Container で利用（hook 不要）
import { updateProfile } from "@features/settings/api/settings";

const handleSave = async () => {
  try {
    await updateProfile(formData);
    toast.success("保存しました");
  } catch (e) {
    showErrorToast(e);
  }
};
```

### 複雑 mutation: hook で state 管理

state（楽観的更新の locking、楽観的データ、ロールバック）が必要なら hook 化:

```ts
// features/tasks/hooks/mutation/useTaskMutations.ts
export const useTaskMutations = ({ tasks, setTasks, ... }) => {
  // 楽観的更新 + ロールバック + toast
  return { updateField, toggleStatus, remove, move, ... };
};
```

---

## API 関数のルール

- **1 関数 = 1 エンドポイント**
- 戻り値の型を必ず明示する
- エラーハンドリングは `throwApiError` で統一（401 は自動リダイレクト）
- BigInt 等の値変換は API 関数側で完結させる
- 型（input / response）は同じファイル内に定義 or `types/` に分離

```ts
// features/goals/api/goals.ts
import { API_ROUTES } from "@constants/api-routes";
import { throwApiError } from "@lib/api-client";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";

export const updateGoal = async (id: string, input: UpdateGoalInput): Promise<void> => {
  const response = await fetch(API_ROUTES.goals.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "ゴールの更新に失敗しました");
};
```

---

## query hook パターン（補足）

- `@shared/hooks/useQuery` をラップする
- fetcher は `api/` 配下の純粋関数を `useCallback` で薄くラップ
- 内部で fetch を書かない（テスト容易性のため）

---

## テスト戦略

- **API ラッパー** (`api/{X}.ts`): 純粋関数として単体テスト
  - `vi.spyOn(global, "fetch")` で fetch をモック
  - 正常系・エラー系をカバー
- **hook**: 薄いラッパーなので基本不要。複雑 mutation hook のみテスト
- **削除 → 純粋関数化** したものは、旧 hook テストを `api/` 側に統合移行する
