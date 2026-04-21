# フロントエンドアーキテクチャ設計

**更新日**: 2026-04-20

---

## 1. ディレクトリ構成

Next.js 公式推奨の「app はルーティング専用、ロジックは外に置く」パターンを採用する。

```
src/
├── app/                          # ルーティング専用（薄く保つ）
│   ├── layout.tsx                # ルートレイアウト（html, body, providers）
│   ├── page.tsx                  # ランディングページ (/)
│   ├── not-found.tsx
│   ├── (auth)/                   # 認証不要ページ（Route Group）
│   │   ├── layout.tsx            # 認証不要レイアウト（ヘッダーなし等）
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── signup/
│   │       └── page.tsx
│   ├── api/v1/                   # API Routes（REST エンドポイント）
│   │   ├── auth/
│   │   │   ├── _lib/             # ドメイン固有の service
│   │   │   ├── signup/route.ts
│   │   │   ├── login/route.ts
│   │   │   └── logout/route.ts
│   │   ├── goals/
│   │   │   ├── _lib/             # goal-service, goal-repository
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   └── ...                   # tasks, time-entries, weekly-reviews
│   └── (app)/                    # 認証必須ページ（Route Group）
│       ├── layout.tsx            # サイドバー + ヘッダー付きレイアウト
│       ├── dashboard/
│       │   ├── page.tsx
│       │   └── loading.tsx
│       ├── focus/
│       │   └── page.tsx
│       ├── calendar/
│       │   ├── page.tsx
│       │   └── loading.tsx
│       ├── goals/
│       │   ├── page.tsx
│       │   ├── loading.tsx
│       │   └── [id]/
│       │       └── page.tsx
│       ├── reviews/
│       │   ├── page.tsx
│       │   └── loading.tsx
│       ├── insights/
│       │   └── page.tsx
│       └── settings/
│           └── page.tsx
│
├── features/                     # 機能モジュール（メインのロジック置き場）
│   ├── auth/
│   │   ├── components/           # LoginForm, SignupForm
│   │   ├── hooks/                # useAuth
│   │   └── actions.ts            # Server Actions (signIn, signUp)
│   ├── timer/
│   │   ├── components/           # Timer, FocusTimer, QuickStart
│   │   ├── hooks/                # useTimer, useStopwatch
│   │   └── types.ts
│   ├── tasks/
│   │   ├── components/           # TaskList, TaskCard, TaskForm
│   │   ├── hooks/                # useTasks
│   │   └── types.ts
│   ├── goals/
│   │   ├── components/           # GoalCard, GoalProgress
│   │   ├── hooks/                # useGoals
│   │   └── types.ts
│   ├── reviews/
│   │   ├── components/           # ReviewCard, ReviewWizard
│   │   ├── hooks/                # useReviews
│   │   └── types.ts
│   ├── calendar/
│   │   ├── components/           # CalendarView, TimeBlock
│   │   ├── hooks/                # useCalendar
│   │   └── types.ts
│   └── insights/
│       ├── components/           # EnergyMap, InsightCard
│       ├── hooks/                # useInsights
│       └── types.ts
│
├── components/                   # 共通 UI コンポーネント
│   ├── ui/                       # shadcn/ui ベース（Button, Input, Card 等）
│   └── layouts/                  # Sidebar, Header, AppShell
│
├── lib/                          # ユーティリティ・インフラ
│   ├── api-client.ts             # Rails API との通信クライアント
│   ├── auth.ts                   # 認証ヘルパー（Cookie 検証等）
│   └── utils.ts                  # 汎用ユーティリティ
│
├── hooks/                        # 共通カスタムフック
│   └── use-media-query.ts
│
├── types/                        # グローバル型定義
│   ├── api.ts                    # API レスポンス型
│   └── models.ts                 # ドメインモデル型
│
└── constants/
    └── api-routes.ts             # API エンドポイント定数
```

### なぜこの構成か

| 方針 | 理由 |
|------|------|
| `app/` はルーティング専用 | page.tsx は薄いラッパーに徹し、ロジックは `features/` に置く。ルート追加/変更時の影響を最小化 |
| `features/` で機能分割 | タイマー・タスク・レビューなど機能ごとにコンポーネント・フック・型をまとめる。関連コードが近くにある |
| Route Groups `(auth)` / `(app)` | 認証有無でレイアウトを分離。URL には影響しない |
| `components/ui/` は shadcn/ui | 基礎 UI は shadcn/ui で統一。カスタムコンポーネントは `features/` に置く |

---

## 2. レイヤー境界ルール

`eslint-plugin-boundaries` でレイヤー間の依存方向を静的に検査する。

### レイヤー定義

| レイヤー | パス | 役割 |
|---------|------|------|
| app-pages | `src/app/**/page.tsx`, `layout.tsx` | ルーティング・ページ表示 |
| api-routes | `src/app/api/**` | API エンドポイント |
| features | `src/features/**` | 機能モジュール（UI + フック） |
| services | `src/services/**` | ビジネスロジック |
| repositories | `src/repositories/**` | データアクセス（Prisma） |
| schemas | `src/schemas/**` | Zod バリデーションスキーマ |
| components | `src/components/**` | 共通 UI コンポーネント |
| hooks | `src/hooks/**` | 共通カスタムフック |
| providers | `src/providers/**` | Context Provider |
| lib | `src/lib/**` | ユーティリティ・インフラ |
| types | `src/types/**` | グローバル型定義 |
| constants | `src/constants/**` | 定数 |

### 依存方向ルール

```
features → API Routes → services → repositories → Prisma
             ↓             ↓            ↓
          schemas        schemas      schemas
             ↓             ↓
            lib           lib
```

| from | disallow | 理由 |
|------|----------|------|
| features | services, repositories | API Route 経由でアクセスする |
| api-routes | repositories | services 経由でアクセスする |
| repositories | services, features, api-routes, components, hooks, providers | Prisma と schemas のみ参照 |
| services | features, api-routes, components, hooks, providers | repositories, schemas, lib のみ参照 |

### 除外

`src/test/**` と `src/generated/**` はルールの対象外。

---

## 3. Server Components vs Client Components

### 判断基準

| Server Component にする | Client Component にする |
|-------------------------|------------------------|
| ページの初期表示（データフェッチ） | タイマー（リアルタイム更新） |
| レイアウト・ナビゲーション | フォーム入力・バリデーション |
| 静的な情報表示 | ドラッグ&ドロップ |
| SEO が必要なコンテンツ | モーダル・ドロワーの開閉 |
| | カレンダーのインタラクション |
| | 音声再生（環境音） |

### Pomovue での適用

```
app/(app)/dashboard/page.tsx        → Server Component（データフェッチ）
  └── features/timer/QuickStart.tsx → Client Component（タイマー操作）
  └── features/timer/Timeline.tsx   → Client Component（インタラクション）

app/(app)/focus/page.tsx            → Server Component（設定読み込み）
  └── features/timer/FocusTimer.tsx → Client Component（タイマー・音声）

app/(app)/reviews/page.tsx          → Server Component（レビュー一覧取得）
  └── features/reviews/ReviewCard   → Client Component（展開・編集）
```

### ルール

1. **`"use client"` は必要最小限のコンポーネントに付ける**。page.tsx には付けない
2. **Server Component でデータを取得し、Client Component に props で渡す**
3. **Context Provider は `app/layout.tsx` の近くに置く**（認証状態など）

---

## 4. データフェッチ戦略

### Rails API との通信パターン

Pomovue はバックエンドが別リポジトリ（Rails API）なので、`fetch` でHTTP通信する。

```typescript
// src/lib/api-client.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function apiClient<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    credentials: "include",  // httpOnly Cookie を送信
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status}`);
  }

  return res.json();
}
```

### Server Component でのフェッチ

```typescript
// app/(app)/dashboard/page.tsx
import { apiClient } from "@/lib/api-client";
import { Timeline } from "@/features/timer/components/Timeline";

export default async function DashboardPage() {
  const todayEntries = await apiClient("/time_entries/today");

  return (
    <div>
      <h1>ダッシュボード</h1>
      <Timeline entries={todayEntries} />
    </div>
  );
}
```

### Client Component でのフェッチ（SWR）

タイマーやリアルタイム更新が必要な部分は SWR を使う。

```typescript
// features/timer/hooks/useTimer.ts
"use client";
import useSWR from "swr";

export function useTimer() {
  const { data, mutate } = useSWR("/api/v1/timer/current", fetcher);
  // ...
}
```

### 使い分け

| パターン | 使う場面 |
|---------|---------|
| Server Component + `fetch` | 初期表示のデータ（レビュー一覧、ゴール一覧） |
| SWR | リアルタイム性が必要（タイマー状態、今日のエントリー更新後） |
| Server Actions | ミューテーション（タスク作成、レビュー保存） |

---

## 5. 認証

### 方針

- Rails API が JWT を httpOnly Cookie で発行する
- Next.js は Cookie を `credentials: "include"` で送信する
- 認証状態は `(app)/layout.tsx` で確認し、未認証なら `/login` にリダイレクト

### 実装パターン

```typescript
// src/lib/auth.ts
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiClient } from "./api-client";

export async function getSession() {
  try {
    const user = await apiClient("/me");
    return user;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}
```

```typescript
// app/(app)/layout.tsx
import { requireAuth } from "@/lib/auth";
import { AppShell } from "@/components/layouts/AppShell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  return <AppShell user={user}>{children}</AppShell>;
}
```

---

## 6. 状態管理

### 方針: 最小限の状態管理

| 状態の種類 | 管理方法 |
|-----------|---------|
| サーバーデータ（タスク、ゴール、レビュー） | SWR でキャッシュ・再検証 |
| タイマー状態（実行中/停止中、経過時間） | React useState / useRef |
| UI 状態（モーダル開閉、フィルター） | React useState |
| 認証状態 | Context（layout で取得→Provider で配布） |
| テーマ | CSS 変数 + Tailwind |

グローバル状態管理ライブラリ（Zustand 等）は**初期段階では導入しない**。
タイマー状態が複雑化した場合に検討する。

---

## 7. スタイリング

### Tailwind CSS v4 + shadcn/ui

- ユーティリティクラスで記述。カスタム CSS は原則不要
- shadcn/ui でベースコンポーネントを統一
- レスポンシブ: モバイルファースト（`sm:` `md:` `lg:`）

### カラー設計

CSS 変数で管理し、ダークモード対応を見据える。

```css
/* src/app/globals.css */
@theme {
  --color-primary: #6366f1;
  --color-background: #fafafa;
  --color-foreground: #171717;
  --color-muted: #737373;
  --color-accent: #818cf8;
}
```

---

## 8. エラーハンドリング

### ルートレベル

```
app/(app)/
├── error.tsx          # 認証済みページ共通のエラーUI
├── not-found.tsx      # 404
└── dashboard/
    └── error.tsx      # ダッシュボード固有のエラーUI（必要に応じて）
```

### API エラー

```typescript
// src/lib/api-client.ts
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}
```

---

## 9. パフォーマンス

| 施策 | 実装 |
|------|------|
| `loading.tsx` | 各ルートにスケルトン UI を配置 |
| Suspense | データフェッチ部分を細かく Suspense で囲む |
| Dynamic Import | フォーカスタイマー・カレンダーなど重いコンポーネントを遅延読み込み |
| Image 最適化 | `next/image` を使用 |

---

## 10. 推奨ライブラリ

| カテゴリ | ライブラリ | 用途 |
|---------|-----------|------|
| UI | shadcn/ui | ベースコンポーネント |
| データフェッチ | SWR | クライアントサイドのデータ取得・キャッシュ |
| フォーム | React Hook Form + Zod | フォームバリデーション |
| 日付 | date-fns | 日付操作（軽量） |
| アイコン | Lucide React | アイコン（shadcn/ui と統一） |
| チャート | Recharts | 統計グラフ（週次レビュー・インサイト） |
| アニメーション | Framer Motion | ページ遷移・タイマーアニメーション |
