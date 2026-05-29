# 状態管理・カスタムフック設計

**更新日**: 2026-05-16

---

## 1. 状態管理の方針

Pomovue ではグローバルな状態管理ライブラリ（Redux / Zustand など）を使用しない。
状態は以下の優先順位で管理する。

| 優先順位 | 手段 | 対象 |
|---------|------|------|
| 1 | `useState` | ページ・コンポーネント内のローカル状態 |
| 2 | カスタムフック | 複数コンポーネントをまたぐ状態・ロジック |
| 3 | React Context | 認証状態など、アプリ全体で参照される状態 |

### Context を使う基準

- ページをまたいで参照されるが、URL に乗せるほどではない
- Props のバケツリレーが3階層以上になる場合

### Context のファイル分割パターン

Context は「型定義 + Context 作成」と「Provider 本体」を別ファイルに分割する。

```
{feature}/context/
├── {Feature}Context.tsx    # 型定義 + createContext + initialState
└── {Feature}Provider.tsx   # Provider コンポーネント（hooks・effects・コールバック）
```

| ファイル | 責務 |
|---------|------|
| `{Feature}Context.tsx` | `createContext`、型 export（`State`、`ContextValue` 等）、`initialState` |
| `{Feature}Provider.tsx` | `"use client"` Provider。state 管理、副作用、アクション関数を定義し `Context.Provider` で配信 |

実例: `shared/providers/AuthProvider.tsx`、`features/pomodoro-timer/context/`

---

## 2. カスタムフックの設計

### 基本構造

カスタムフックは以下のルールに従って実装する。

- `useState` には常に型パラメータをつける（`string` / `boolean` / `number` などの単純な型も省略しない）
- フックの戻り値型は型エイリアスで定義して明示する
- 複数の状態をまとめる場合は `State` 型エイリアスを使う

```ts
// components/pages/Summary/list/hooks/useFetchSummary.ts
import { useState, useEffect } from 'react'
import { fetchSummary } from '@/api/summary'
import type { Summary } from '@/models/summary'

// 状態をまとめる型エイリアス
type State = {
  data: Summary | null
  isLoading: boolean
  error: string | null
}

// フックの戻り値型エイリアス
type UseFetchSummaryReturn = State & {
  refresh: () => void
}

export const useFetchSummary = (): UseFetchSummaryReturn => {
  const [state, setState] = useState<State>({
    data: null,
    isLoading: true,
    error: null,
  })
  const [version, setVersion] = useState<number>(0)

  const refresh = (): void => {
    setState((prev) => ({ ...prev, isLoading: true }))
    setVersion((n) => n + 1)
  }

  useEffect(() => {
    let cancelled = false

    fetchSummary()
      .then((data) => {
        if (!cancelled) setState({ data, isLoading: false, error: null })
      })
      .catch(() => {
        if (!cancelled) setState({ data: null, isLoading: false, error: 'データの取得に失敗しました' })
      })

    return () => { cancelled = true }
  }, [version])

  return { ...state, refresh }
}
```

### 汎用 useQuery フック（実装済み）

データ取得フックの共通パターン（useState + useEffect + version）は `src/shared/hooks/useQuery.ts` に汎用化済み。各 feature の query hook はこれをラップして使用する。

```ts
import { useQuery } from "@shared/hooks/useQuery";

export function useGetGoals(status?: string) {
  const fetcher = useCallback(async () => fetchGoals(status), [status]);
  return useQuery<Goal[]>({ fetcher, initialData: [], deps: [status] });
}
```

`useQuery` が返すもの:
- `data` — 取得データ
- `setData` — 楽観的更新用セッター
- `isLoading` — ローディング状態
- `refetch()` — ローディング表示付き再取得
- `silentRefetch()` — ローディング表示なし再取得

### 大原則: hook は React state 管理が必要なときだけ

| あれば hook | なければ純粋関数（`api/` または `lib/`）|
|---|---|
| React state を持つ（`useState`） | state なし、副作用なし |
| `useEffect` で side effect 管理 | 関数呼び出すだけ |
| 楽観的更新 + ロールバック | 投げて結果待つだけ |
| `useContext` 利用 | context 不要 |
| クリーンアップが必要 | unmount に関係なし |

→ 単純な「`fetch` + `throwApiError` だけ」の mutation は **hook にしない**。`features/{feature}/api/{feature}.ts` に純粋関数として書く。

### フックの命名規則

| 種別 | プレフィックス | 例 |
|------|--------------|-----|
| データ取得（state 持つため hook） | `useGet` | `useGetGoals`, `useGetInsights` |
| 複雑 mutation（state + 楽観的更新） | `use` + ドメイン | `useTaskMutations` |
| UI 状態管理 | `use` + 動詞/名詞 | `useModal`, `useFilter`, `useToggle` |

> 単純 mutation（`create` / `update` / `delete`）は hook にせず純粋関数化する。命名は `createTask`, `updateGoal`, `deleteTask` のように `use` 接頭辞なし。

### フックの配置場所

| 種別 | 配置場所 |
|------|---------|
| データ取得（query） | `features/{feature}/hooks/query/` |
| 複雑 mutation（state 持つ） | `features/{feature}/hooks/mutation/` |
| UI / Utility hook | `features/{feature}/hooks/` 直下 |
| 一覧画面専用 | `features/{feature}/list/hooks/query/` または `mutation/` |
| 詳細画面専用 | `features/{feature}/detail/hooks/query/` または `mutation/` |
| 汎用フック | `shared/hooks/` |

### フックに持たせるもの・持たせないもの

| 持たせるもの | 持たせないもの |
|-------------|--------------|
| state（楽観的更新、ローディング等） | 単純な fetch 呼び出しだけ（→ `api/` へ）|
| effect / context / ref の取り扱い | JSX・レンダリングロジック |
| コールバック関数の定義 | スタイル・クラス名 / DOM 直接操作 |

---

## 3. API 関数の書き方

API ラッパー（純粋 async 関数）は **`features/{feature}/api/{feature}.ts`** に集約する。hook ファイル内に fetch を直接書かない。

```ts
// features/goals/api/goals.ts
import { API_ROUTES } from "@constants/api-routes";
import { throwApiError } from "@lib/api-client";

import type { Goal } from "../types/goal";
import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";

export const fetchGoals = async (status?: string): Promise<Goal[]> => {
  const url = status ? `${API_ROUTES.goals.list}?status=${status}` : API_ROUTES.goals.list;
  const response = await fetch(url);
  if (!response.ok) await throwApiError(response, "ゴールの取得に失敗しました");
  const json = (await response.json()) as { data: Goal[] };
  return json.data;
};

export const updateGoal = async (id: string, input: UpdateGoalInput): Promise<void> => {
  const response = await fetch(API_ROUTES.goals.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "ゴールの更新に失敗しました");
};
```

### API 関数のルール

- 1 関数 = 1 エンドポイント
- 戻り値の型は必ず明示する
- エラーハンドリングは `throwApiError` で統一（401 は自動リダイレクト）
- BigInt 等の値変換は API 関数内で完結
- 命名: 取得は `fetch`、作成は `create`、更新は `update`、削除は `delete`、upsert は `upsert`

### 利用パターン

#### query: hook 経由

```ts
// features/goals/hooks/query/useGetGoals.ts
import { useCallback } from "react";
import { useQuery } from "@shared/hooks/useQuery";
import { fetchGoals } from "../../api/goals";

export const useGetGoals = (status?: string) => {
  const fetcher = useCallback(() => fetchGoals(status), [status]);
  return useQuery<Goal[]>({ fetcher, initialData: [], deps: [status] });
};
```

#### 単純 mutation: 純粋関数を直接呼ぶ（hook 不要）

```ts
// Container 等で
import { updateGoal } from "@features/goals/api/goals";

const handleSave = async () => {
  try {
    await updateGoal(id, formData);
    toast.success("保存しました");
  } catch (e) {
    showErrorToast(e);
  }
};
```

#### 複雑 mutation: hook で state 管理

楽観的更新 + ロールバック + state 管理が必要なら hook 化:

```ts
// features/tasks/hooks/mutation/useTaskMutations.ts
export const useTaskMutations = ({ tasks, setTasks, ... }) => {
  // 楽観的更新 + ロールバック + toast
  return { updateField, toggleStatus, remove, ... };
};
```

---

## 3-2. API ラッパーのテスト

- 純粋関数なので `vi.spyOn(global, "fetch")` で単体テスト
- ファイル: `features/{feature}/api/{feature}.test.ts`
- hook 側のテストは不要（薄いラッパーのため）
- 複雑 mutation hook はテスト書く

---

## 4. 非同期処理のパターン

### ローディング・エラー状態の管理

状態を個別に管理するより、`State` 型にまとめて `setState` で一括更新する方が整合性を保ちやすい。

```ts
// 推奨: State 型にまとめて管理する
type State = {
  tasks: Task[]
  isLoading: boolean
  error: string | null
}

const [state, setState] = useState<State>({
  tasks: [],
  isLoading: true,
  error: null,
})

// 更新時は部分的に上書きする
setState((prev) => ({ ...prev, isLoading: false, tasks: result }))

// 個別に管理するパターンも可（状態が少ない場合）
const [isOpen, setIsOpen] = useState<boolean>(false)
const [selectedId, setSelectedId] = useState<number | null>(null)
```

### 楽観的更新（optimistic update）

即座な UI 反応が必要な場合のみ使用する。

```ts
const handleComplete = async (taskId: number) => {
  // 先に UI を更新
  setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, status: 'done' } : t))

  try {
    await completeTask(taskId)
  } catch {
    // 失敗したらロールバック
    setTasks(originalTasks)
    showToast.error('タスクの完了に失敗しました')
  }
}
```

### 並列リクエスト

```ts
// 依存関係のない複数の API 呼び出しは Promise.all でまとめる
const [tasks, goals] = await Promise.all([
  fetchTasks(goalId),
  fetchGoals(),
])
```

---

## 5. useEffect のベストプラクティス

プロジェクトの ESLint は `react-hooks/set-state-in-effect` / `react-hooks/exhaustive-deps` / `react-hooks/rules-of-hooks` を有効化している。lint エラーを頻発させないため、以下のルールに従って書くこと。

### 5.1 useEffect は「外部システムとの同期」のときだけ使う

useEffect は **React と外部システム（DOM / API / タイマー / subscription など）を同期する** ためのもの。以下の用途には使わない。

| 使うべきでない | 代わりに |
|---|---|
| props / state から別の state を計算する | `useMemo` または描画時に計算する |
| イベントに応じて state を更新する | イベントハンドラの中で直接 `setState` |
| 初回マウント時だけ走るロジック | 本当に副作用なら useEffect。値の導出ならコンポーネント本体 |
| 子の変更を親に知らせる | 子からコールバックを呼ぶ |

### 5.2 ❌ してはいけないパターン

#### （A）effect の中で同期的に setState を呼ぶ

```ts
// ❌ react-hooks/set-state-in-effect エラー
useEffect(() => {
  setState((prev) => ({ ...prev, isLoading: true }))
  fetchData().then((data) => setState({ data, isLoading: false }))
}, [version])
```

**理由**: cascading render（連鎖的な再描画）を引き起こし、パフォーマンスを劣化させる。

**修正方針**:
- 初期値で表現できるものは `useState` の初期値にする（例: `isLoading: true`）
- 非同期完了後の `setState` は `if (!cancelled)` でガードした上で OK
- effect 内の「同期的な」 `setState` は基本的に書かない

```ts
// ✅ 初期値で isLoading: true を表現し、effect 内の同期 setState をなくす
const [state, setState] = useState<State>({ data: null, isLoading: true, error: null })

useEffect(() => {
  let cancelled = false
  fetchData()
    .then((data) => {
      if (!cancelled) setState({ data, isLoading: false, error: null })
    })
    .catch(() => {
      if (!cancelled) setState({ data: null, isLoading: false, error: '取得に失敗しました' })
    })
  return () => { cancelled = true }
}, [version])
```

#### （B）useState の初期化関数で localStorage / sessionStorage を読む

```ts
// ❌ ハイドレーション不整合（サーバー: null / クライアント: 値あり）
const [state, setState] = useState(() => {
  const saved = localStorage.getItem("key")
  return saved ? JSON.parse(saved) : defaultValue
})
```

**理由**: `useState` の初期化関数は SSR でも実行される。`localStorage` はブラウザにしか存在しないため、サーバーとクライアントで異なる初期値になりハイドレーション不整合が発生する。`typeof window !== "undefined"` で分岐しても同じ問題が起きる。

**修正方針**: デフォルト値で初期化し、`useEffect` + 非同期パターンで復元する。

```ts
// ✅ サーバー/クライアントで同じ初期値 → useEffect で復元
const [state, setState] = useState(defaultValue)

useEffect(() => {
  let cancelled = false
  Promise.resolve(localStorage.getItem("key")).then((saved) => {
    if (cancelled) return
    if (saved) setState(JSON.parse(saved))
  })
  return () => { cancelled = true }
}, [])
```

> **注意**: `Promise.resolve()` でラップするのは `react-hooks/set-state-in-effect` ルールを満たすため。同期的に `setState` を呼ぶとカスケードレンダリングの原因になる。

#### （C）依存配列を省略 / 嘘をつく

```ts
// ❌ exhaustive-deps エラー: taskId を使っているのに依存配列が空
useEffect(() => {
  fetchTask(taskId).then(setTask)
}, [])
```

```ts
// ❌ 「1 回だけ走らせたい」ために依存を嘘にするのも NG
useEffect(() => {
  loadInitialData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [])
```

**修正方針**: effect で参照する値はすべて依存配列に入れる。「1 回だけ」にしたいなら、その値が変わらない構造にリファクタする（例: `useCallback` で関数を安定化させる）。

#### （D）イベント用ロジックを effect に入れる

```ts
// ❌ ボタンクリックで走るべき処理を effect に入れている
useEffect(() => {
  if (shouldSubmit) {
    submitForm()
    setShouldSubmit(false)
  }
}, [shouldSubmit])
```

**修正方針**: クリックハンドラの中で直接 `submitForm()` を呼ぶ。`shouldSubmit` state 自体を消す。

#### （E）props から state を導出するために effect を使う

```ts
// ❌ props が変わるたびに 2 回再描画される
useEffect(() => {
  setFullName(`${firstName} ${lastName}`)
}, [firstName, lastName])
```

```ts
// ✅ 描画時に直接計算する
const fullName = `${firstName} ${lastName}`
```

### 5.3 ✅ 推奨パターン

#### データ取得フック（キャンセル対応込み）

```ts
type State = {
  data: Data | null
  isLoading: boolean
  error: string | null
}

export const useFetchData = (id: number) => {
  // isLoading の初期値を true にして effect 内の同期 setState を避ける
  const [state, setState] = useState<State>({ data: null, isLoading: true, error: null })
  const [version, setVersion] = useState(0)

  const refresh = () => {
    setState((prev) => ({ ...prev, isLoading: true }))
    setVersion((n) => n + 1)
  }

  useEffect(() => {
    // StrictMode の二重実行や ID 切り替え時の競合を防ぐためにキャンセルフラグを置く
    let cancelled = false

    fetchData(id)
      .then((data) => {
        if (!cancelled) setState({ data, isLoading: false, error: null })
      })
      .catch(() => {
        if (!cancelled) setState({ data: null, isLoading: false, error: '取得に失敗しました' })
      })

    return () => {
      cancelled = true
    }
  }, [id, version]) // 参照する値は漏れなく依存配列へ

  return { ...state, refresh }
}
```

#### ページコンポーネントでの CRUD + フィルタ + リフレッシュ

カスタムフックに切り出すほどではないが、一覧取得 + CRUD + フィルタが必要なページコンポーネントでの推奨パターン。

**ポイント:**
- `isLoading` は `State` 型に含めて `useState` の初期値で `true` にし、effect 内の同期 `setState` をなくす
- リフレッシュは `version` state をインクリメントして useEffect を再実行させる
- `useCallback` や `useReducer` は使わず、シンプルに保つ

```ts
"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

type GoalsState = {
  data: Goal[]
  isLoading: boolean
}

export function GoalsPage() {
  const [state, setState] = useState<GoalsState>({ data: [], isLoading: true })
  const [filter, setFilter] = useState<string>("all")
  const [version, setVersion] = useState<number>(0)

  // --- データ取得: useEffect + version パターン ---
  useEffect(() => {
    let cancelled = false
    const status = filter === "all" ? undefined : filter
    fetchGoals(status)
      .then((data) => {
        if (!cancelled) setState({ data, isLoading: false })
      })
      .catch(() => {
        if (!cancelled) {
          setState({ data: [], isLoading: false })
          toast.error("取得に失敗しました")
        }
      })
    return () => { cancelled = true }
  }, [filter, version])

  // --- リフレッシュ: version をインクリメント ---
  const reload = () => {
    setState((prev) => ({ ...prev, isLoading: true }))
    setVersion((v) => v + 1)
  }

  // --- CRUD ハンドラ: イベントハンドラ内で直接実行 ---
  const handleDelete = async (id: string) => {
    await deleteGoal(id)
    toast.success("削除しました")
    reload()  // ← 成功後にリフレッシュ
  }

  const handleCreate = async (data: CreateInput) => {
    await createGoal(data)
    toast.success("作成しました")
    reload()
  }
}
```

**なぜこのパターンか:**

| 問題 | 解決策 |
|------|--------|
| `setIsLoading(true)` を effect 内で呼ぶと lint エラー | State 型に含めて初期値 `true`。reload 時はイベントハンドラ内で `setState` |
| `useCallback` + `loadGoals()` を effect 内で呼ぶと lint エラー | `version` state を依存配列に入れて effect を再トリガー |
| `useReducer` は不要な複雑さ | `useState` + `version` で十分 |

#### 最新値を安全に参照したいとき（ref パターン）

effect / コールバックから「最新の state」を参照したいだけのケースでは、state を依存配列に入れて effect を再実行するのではなく、ref にミラーしてから参照する。

```ts
const dataRef = useRef(data)
useEffect(() => {
  dataRef.current = data
}, [data])

// 別の effect やコールバックでは依存にしないで dataRef.current を読む
```

#### DOM イベントの購読

```ts
useEffect(() => {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
}, [onClose])
```

### 5.4 チェックリスト

新しい useEffect を書いたら、commit 前に以下を確認する。

- [ ] その処理は本当に「外部システムとの同期」か？（props 由来の計算なら useMemo / 描画時計算にする）
- [ ] 初期 state で表現できる値を effect 内で同期 setState していないか？
- [ ] effect 内で参照しているすべての値が依存配列に入っているか？
- [ ] 依存配列の値が頻繁に変わって無限ループにならないか？（ならないなら useCallback / useMemo で安定化）
- [ ] 非同期処理がある場合、アンマウント / 依存更新時にキャンセル or ガードしているか？
- [ ] クリーンアップ関数で購読解除・タイマー解除・AbortController.abort() をしているか？
- [ ] ESLint の `react-hooks/*` 警告を `eslint-disable` で抑えていないか？

> **例外**: モーダル/フォームの `useEffect` 内で `open` props に応じた `reset()` / `setState()` を呼ぶパターンでは、`// eslint-disable-next-line react-hooks/set-state-in-effect` を付与してよい。ただしコメントで理由を明記すること。

---

## 6. オンボーディング状態の保存と参照（計画中 / Issue #435）

オンボーディング関連の状態は「DB が真実、localStorage はキャッシュ」のパターンで管理する。デバイス横断で一貫した体験を提供しつつ、API 待ちなしの即時 UI 判定も可能にする。

### 保存先の使い分け

| データ | 保存先 | 理由 |
|--------|--------|------|
| セットアップ完了日時 | `DB: User.onboardingCompletedAt` | リダイレクト判定に必要。サーバーサイドで参照 |
| dismiss / seen 状態 | `DB: User.onboardingMeta (JSON)` | デバイス横断で一貫。後からキー追加で拡張可能 |
| 上記のキャッシュ | `localStorage: pomovue:onboarding:meta` | API 待ちなしで即時 UI 判定。キャッシュとしてのみ使用 |
| チェックリスト進捗（Stage 3） | サーバーサイド計算（保存しない） | タスク / ポモドーロの実績から自動判定 |

### `onboardingMeta` の構造

Stage 1 完了時の初期値:

```jsonc
{
  "dismissed": [],
  "tooltipsSeen": [],
  "setupAnswers": {
    "weeklyHours": "5-10",
    "recommendedPomodoros": 12,
    "customPomodoros": 12
  }
}
```

Stage 2 追加後の例:

```jsonc
{
  "dismissed": ["tasks_banner", "goals_banner"],
  "tooltipsSeen": ["pomodoro_start"],
  "setupAnswers": { /* ... */ }
}
```

### localStorage キャッシュ戦略

| キー | 用途 | Stage |
|------|------|-------|
| `pomovue:onboarding:meta` | `onboardingMeta` のキャッシュ（JSON 全体） | 全 Stage |

- 1 つのキーで全状態をキャッシュ。API から取得した `onboardingMeta` をそのまま保存
- バナーを閉じた時は localStorage を即更新 → `PATCH /api/settings/profile` を非同期送信（楽観的更新）
- 失敗時のロールバックは行わず、次回起動時にサーバー値で上書きされる（バナー再表示は許容）

### Hook 設計

```
src/features/onboarding/hooks/
├── query/
│   └── useGetOnboardingStatus.ts     # onboardingCompletedAt + onboardingMeta を取得（layout でガード判定に使用）
└── mutation/
    └── useCompleteOnboarding.ts      # POST /api/onboarding/complete

src/shared/hooks/
└── useDismissGuide.ts                # Stage 2: バナー dismiss + onboardingMeta 更新（localStorage 即時 + PATCH 非同期）
```

`useGetOnboardingStatus` は `localStorage` をフォールバックとして読み、API レスポンスで上書きするパターン。SSR でも使えるよう、初回マウント時のみ `localStorage` を参照する（5.2 (B) で禁じた `useState` 初期化関数での `localStorage` 読みは避け、`useEffect` で読む）。

### サーバーサイドでのガード

リダイレクト判定はサーバーサイドで行う（クライアントでの判定だけだと一瞬旧画面が見える）:

```ts
// src/app/(authenticated)/layout.tsx
const user = await getUserOrRedirect()
if (!user.onboardingCompletedAt && pathname !== '/onboarding') {
  redirect('/onboarding')
}
if (user.onboardingCompletedAt && pathname === '/onboarding') {
  redirect('/tasks')
}
```
