# アーキテクチャ設計

**更新日**: 2026-04-22

---

## 1. 設計原則

Colocation + Features の 2 原則で構成する。

| 原則 | 説明 |
|------|------|
| **Colocation（近接配置）** | 使う場所の近くにファイルを置く。関連コードが 1 箇所にまとまる |
| **Features（機能単位分割）** | 「認証に関わるものは全て `features/auth/` にある」状態を作る |

### 3 つの基本ルール

1. **`app/` はルーティングのみ** — `page.tsx` は Feature コンポーネントを呼ぶだけ。ロジックを書かない
2. **`features/` が主役** — 機能固有の components / fetchers / hooks / types を凝集する
3. **`components/ui/` は汎用のみ** — Button, Input 等のビジネスロジックなしパーツ

### 依存方向（一方向）

```
app/ → features/ → components/ & lib/ & schemas/
```

- **features 間の相互 import は禁止**。共通で使うものは `components/` や `schemas/` に引き上げる
- `eslint-plugin-boundaries` で依存方向を静的に検査する

---

## 2. ディレクトリ構成

```
src/
├── app/                              # ルーティング定義のみ
│   ├── (public)/                     # 認証不要ページ
│   │   ├── page.tsx                  #   LP を呼ぶだけ
│   │   ├── login/page.tsx            #   LoginForm を呼ぶだけ
│   │   ├── signup/page.tsx           #   SignupForm を呼ぶだけ
│   │   └── layout.tsx                #   GuestOnly ガード
│   ├── (private)/                     # 認証必須ページ
│   │   ├── dashboard/page.tsx        #   DashboardPage を呼ぶだけ
│   │   ├── focus/page.tsx
│   │   ├── tasks/page.tsx
│   │   ├── goals/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── calendar/page.tsx
│   │   ├── review/page.tsx
│   │   ├── insights/page.tsx
│   │   ├── settings/page.tsx
│   │   └── layout.tsx                #   RequireAuth + AppLayout
│   ├── api/v1/                       # API Route（REST エンドポイント）
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── signup/route.ts
│   │   │   └── logout/route.ts
│   │   ├── tasks/
│   │   │   ├── route.ts              #   GET / POST
│   │   │   └── [id]/
│   │   │       ├── route.ts          #   GET / PATCH / DELETE
│   │   │       └── complete/route.ts #   PATCH
│   │   ├── goals/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   ├── milestones/
│   │   │   └── [id]/route.ts
│   │   ├── focus-sessions/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   └── weekly-reviews/
│   │       ├── route.ts
│   │       └── [id]/route.ts
│   └── layout.tsx                    # ルートレイアウト（フォント, Toaster）
│
├── styles/
│   └── globals.css                   # グローバル CSS（デザイントークン等）
│
├── features/                         # ★ 機能単位で凝集
│   ├── auth/
│   │   ├── components/               #   LoginForm.tsx, SignupForm.tsx
│   │   ├── fetchers/                 #   login.ts, signup.ts, logout.ts, getMe.ts
│   │   ├── hooks/                    #   useLogin.ts, useSignup.ts, useOAuthError.ts
│   │   └── types/                    #   index.ts
│   ├── tasks/
│   │   ├── components/               #   TaskList.tsx, TaskCard.tsx, TaskCreateModal.tsx
│   │   ├── fetchers/                 #   getTasks.ts, createTask.ts, updateTask.ts
│   │   ├── hooks/                    #   useTasks.ts, useTaskForm.ts
│   │   └── types/                    #   index.ts
│   ├── goals/
│   │   ├── components/               #   GoalList.tsx, GoalCard.tsx
│   │   ├── fetchers/                 #   getGoals.ts, createGoal.ts
│   │   ├── hooks/                    #   useGoals.ts
│   │   └── types/                    #   index.ts
│   ├── focus/
│   │   ├── components/               #   FocusPage.tsx, FocusTimer.tsx, BreakTimer.tsx
│   │   ├── fetchers/                 #   startSession.ts, completeSession.ts
│   │   ├── hooks/                    #   useFocusTimer.ts, useFocusSession.ts
│   │   └── types/                    #   index.ts
│   ├── review/
│   │   ├── components/               #   ReviewPage.tsx, ReviewCard.tsx
│   │   ├── fetchers/                 #   getReviews.ts, createReview.ts
│   │   ├── hooks/                    #   useReviews.ts
│   │   └── types/                    #   index.ts
│   ├── dashboard/
│   │   └── components/               #   DashboardPage.tsx
│   ├── calendar/
│   ├── insights/
│   └── settings/
│
├── components/                       # アプリ全体で使う汎用コンポーネント
│   ├── ui/                           #   Button.tsx, Input.tsx, Label.tsx
│   ├── layouts/                      #   AppLayout.tsx, Sidebar.tsx
│   └── shared/                       #   BrandLogo.tsx, BrandPanel.tsx, Loading.tsx
│
├── schemas/                          # Zod スキーマ（API Route + フロントで共有）
│   ├── auth.ts
│   ├── task.ts
│   ├── goal.ts
│   ├── focusSession.ts
│   └── weeklyReview.ts
│
├── lib/                              # 外部ライブラリの設定・ユーティリティ
│   ├── prisma.ts                     #   Prisma Client
│   ├── supabase/                     #   Supabase 設定
│   ├── apiClient.ts                  #   フロント用 fetch ラッパー
│   ├── apiResponse.ts                #   API Route 共通レスポンスヘルパー
│   ├── errors.ts                     #   ApiError クラス
│   └── utils.ts                      #   cn() 等
│
├── providers/                        # Context Provider
│   └── AuthProvider.tsx
│
├── hooks/                            # アプリ全体で使う汎用 hooks
│   └── useAuth.ts
│
└── types/                            # アプリ全体で使う型
    └── env.d.ts
```

---

## 3. ファイル命名規則

| 対象 | ケース | 例 |
|------|--------|-----|
| `page.tsx` / `layout.tsx` / `route.ts` | Next.js 規約（小文字） | `page.tsx`, `route.ts` |
| コンポーネント | PascalCase | `LoginForm.tsx`, `TaskCard.tsx` |
| hooks | camelCase（use 接頭辞） | `useLogin.ts`, `useTasks.ts` |
| fetchers | camelCase | `createTask.ts`, `getTasks.ts` |
| schemas | camelCase | `task.ts`, `auth.ts` |
| lib | camelCase | `prisma.ts`, `apiClient.ts` |
| providers | PascalCase | `AuthProvider.tsx` |
| types | camelCase | `index.ts`, `env.d.ts` |

---

## 4. 各レイヤーの責務と実装パターン

### app/ — ルーティングのみ

`page.tsx` は Feature コンポーネントを呼ぶだけ。ロジック・データ取得を書かない。

```tsx
// app/(app)/tasks/page.tsx
import { TaskList } from "@/features/tasks/components/TaskList";

import type { Metadata } from "next";

export const metadata: Metadata = { title: "タスク" };

export default function TasksPage() {
  return <TaskList />;
}
```

### API Route — 認証 → バリデーション → DB → レスポンス

services / repository は使わない。API Route が一気通貫で処理する。

```ts
// app/api/v1/tasks/route.ts
import { prisma } from "@/lib/prisma";
import { createTaskSchema } from "@/schemas/task";
import { getAuthUser } from "@/lib/supabase/auth";
import { successResponse, errorResponse } from "@/lib/apiResponse";

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("unauthorized", 401);

  const { searchParams } = new URL(req.url);
  const goalId = searchParams.get("goalId");

  const tasks = await prisma.task.findMany({
    where: { userId: user.id, ...(goalId ? { goalId } : {}) },
    orderBy: { createdAt: "desc" },
  });

  return successResponse({ tasks });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("unauthorized", 401);

  const body = await req.json();
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) return errorResponse("validation_error", 422);

  const task = await prisma.task.create({
    data: { userId: user.id, ...parsed.data },
  });

  return successResponse({ task }, 201);
}
```

### features/*/fetchers/ — 1 ファイル = 1 操作

ファイル名が操作の意図を語る。`api.ts` に全部まとめない。

```ts
// features/tasks/fetchers/createTask.ts
import { apiClient } from "@/lib/apiClient";

import type { Task } from "@/schemas/task";

type CreateTaskInput = {
  goalId: string;
  title: string;
  description?: string;
  priority?: string;
};

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const data = await apiClient.post<{ task: Task }>("/api/v1/tasks", input);
  return data.task;
}
```

```ts
// features/tasks/fetchers/getTasks.ts
import { apiClient } from "@/lib/apiClient";

import type { Task } from "@/schemas/task";

export async function getTasks(goalId?: string): Promise<Task[]> {
  const params = goalId ? `?goalId=${goalId}` : "";
  const data = await apiClient.get<{ tasks: Task[] }>(`/api/v1/tasks${params}`);
  return data.tasks;
}
```

### features/*/components/ — 機能固有の UI

```tsx
// features/tasks/components/TaskCard.tsx
"use client";

import type { Task } from "@/schemas/task";

type Props = {
  task: Task;
  onComplete: (id: string) => void;
};

export const TaskCard = ({ task, onComplete }: Props) => {
  return (
    <div className="card-interactive p-4">
      <h3 className="font-medium">{task.title}</h3>
      <button onClick={() => onComplete(task.id)}>完了</button>
    </div>
  );
};
```

### features/*/hooks/ — 機能固有のロジック

```ts
// features/tasks/hooks/useTasks.ts
"use client";

import { useCallback, useEffect, useState } from "react";

import { getTasks } from "@/features/tasks/fetchers/getTasks";

import type { Task } from "@/schemas/task";

export function useTasks(goalId?: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const data = await getTasks(goalId);
    setTasks(data);
    setLoading(false);
  }, [goalId]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { tasks, loading, refetch: fetch };
}
```

### schemas/ — API Route とフロントで共有

```ts
// schemas/task.ts
import { z } from "zod";

export const createTaskSchema = z.object({
  goalId: z.string().uuid(),
  title: z.string().min(1, "タイトルを入力してください").max(200),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  deadline: z.string().date().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export type Task = {
  id: string;
  userId: string;
  goalId: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high" | null;
  deadline: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
```

### lib/apiResponse.ts — API Route 共通ヘルパー

```ts
// lib/apiResponse.ts
import { NextResponse } from "next/server";

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(code: string, status: number, message?: string) {
  return NextResponse.json(
    { error: { code, message: message ?? code } },
    { status },
  );
}
```

---

## 5. レイヤー境界ルール

`eslint-plugin-boundaries` で依存方向を静的に検査する。

| レイヤー | パス | 参照できる先 |
|---------|------|-------------|
| app-pages | `src/app/**/page.tsx`, `layout.tsx` | features, components, providers, lib |
| api-routes | `src/app/api/**` | schemas, lib（Prisma 含む） |
| features | `src/features/**` | components, schemas, lib, hooks, providers |
| components | `src/components/**` | lib |
| schemas | `src/schemas/**` | なし（依存先なし） |
| lib | `src/lib/**` | なし（依存先なし） |

| 禁止ルール | 理由 |
|-----------|------|
| features → api-routes | fetchers 経由で HTTP リクエストする |
| features 間の相互 import | 共通部分は components/ や schemas/ に引き上げる |
| api-routes → features | API Route はフロントのコードを参照しない |
| components → features | 汎用コンポーネントは機能に依存しない |

---

## 6. Server Components vs Client Components

### 判断基準

| Server Component にする | Client Component にする |
|-------------------------|------------------------|
| ページの初期表示 | タイマー（リアルタイム更新） |
| レイアウト・ナビゲーション | フォーム入力・バリデーション |
| 静的な情報表示 | モーダル・ドロワーの開閉 |
| SEO が必要なコンテンツ | ドラッグ & ドロップ |
| | カレンダーのインタラクション |

### ルール

1. **`"use client"` は必要最小限のコンポーネントに付ける**。page.tsx には付けない
2. **Server Component でデータを取得し、Client Component に props で渡す**
3. **Context Provider は `providers/` に置き、layout.tsx で囲む**

---

## 7. データフェッチ戦略

### API Route 経由の通信

Pomovue は Next.js 内に API Route を持つフルスタック構成。フロントエンドは fetchers 経由で `/api/v1/` にリクエストする。

```ts
// lib/apiClient.ts
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error?.message ?? "エラーが発生しました");
  }

  return res.json();
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
```

### 使い分け

| パターン | 使う場面 |
|---------|---------|
| fetchers（apiClient 経由） | CRUD 操作（タスク作成、ゴール更新 等） |
| Server Component + fetch | 初期表示のデータ取得（SSR が必要な場合） |

---

## 8. 認証

### 方針

- Supabase Auth でユーザー認証
- セッション管理は Supabase のトークンベース
- API Route 内で `getAuthUser()` を呼び出してユーザーを取得
- 未認証なら `errorResponse("unauthorized", 401)` を返す

### フロントエンドのガード

- `(app)/layout.tsx` — `RequireAuth` コンポーネントで認証必須を強制
- `(public)/layout.tsx` — `GuestOnly` コンポーネントでログイン済みユーザーをリダイレクト

---

## 9. エラーハンドリング

### API Route（統一レスポンス）

```json
{
  "error": {
    "code": "not_found",
    "message": "タスクが見つかりません"
  }
}
```

### フロントエンド

```ts
// lib/errors.ts
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
```

### ルートレベルのエラー UI

```
app/(app)/
├── error.tsx          # 認証済みページ共通のエラー UI
├── not-found.tsx      # 404
└── dashboard/
    └── loading.tsx    # ローディング UI
```

---

## 10. 状態管理

| 状態の種類 | 管理方法 |
|-----------|---------|
| サーバーデータ（タスク、ゴール） | hooks 内で fetch + useState |
| タイマー状態（実行中/停止中、経過時間） | useState / useRef |
| UI 状態（モーダル開閉、フィルター） | useState |
| 認証状態 | Context（AuthProvider） |
| テーマ | CSS 変数 + Tailwind |

グローバル状態管理ライブラリ（Zustand 等）は初期段階では導入しない。

---

## 11. スタイリング

### Tailwind CSS v4 + Warm Orange デザインシステム

- ユーティリティクラスで記述。カスタム CSS は原則不要
- `globals.css` で oklch カラートークンを定義
- レスポンシブ: モバイルファースト（`sm:` `md:` `lg:`）
- ダークモードは当面無効（ライトモード固定）

---

## 12. 推奨ライブラリ

| カテゴリ | ライブラリ | 用途 |
|---------|-----------|------|
| UI | Tailwind CSS + 自作コンポーネント | ベース UI |
| フォーム | React Hook Form + Zod | フォームバリデーション |
| トースト | Sonner | 通知表示 |
| 日付 | date-fns | 日付操作（軽量） |
| アイコン | react-icons (Phosphor) | アイコン |
| チャート | Recharts | 統計グラフ |
| アニメーション | Framer Motion | ページ遷移・タイマーアニメーション |
