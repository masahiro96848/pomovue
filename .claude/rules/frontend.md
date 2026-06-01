---
description: フロントエンドコンポーネントを実装・修正するときのルール
globs:
  - "src/pages/**/*.tsx"
  - "src/components/pages/**/*.tsx"
  - "src/components/pages/**/*.ts"
  - "src/shared/components/ui/**/*.tsx"
  - "src/shared/components/layouts/**/*.tsx"
  - "src/shared/components/shared/**/*.tsx"
---

# フロントエンド開発ルール

@docs/development/coding-standards.md
@docs/development/design-system.md

## 大前提: Vite + React Router v7（Library mode / SPA / CSR）

旧スタック（Next.js / RSC / SSR）から移行済み。**Server / Client Component の区別・`"use client"`・`page.tsx` / `layout.tsx` の規約・RSC テンプレートは存在しない。** すべてクライアントで動く通常の React コンポーネント。

## ディレクトリ構成

```
src/pages/                       # React Router v7 のルート + page shell（index.tsx を呼ぶだけ）
└── (authenticated)/goals/index.tsx 等

src/components/pages/{domain}/    # 画面実装（domain → list/detail → 操作）
├── list/                        # 一覧の大元
│   ├── index.tsx                #   Container: hooks を呼び template に渡す
│   ├── template.tsx             #   Layout: presenter + modal を配置（React.memo）
│   └── components/
│       ├── list/                #   操作: 一覧表示
│       │   ├── presenter.tsx    #     UI 組み立て（ui/ を集約）
│       │   ├── ui/              #     部品（GoalTable, GoalFilter 等）
│       │   ├── hooks/           #     useGetGoals（useQuery / useMutation）
│       │   └── api/             #     openapi-fetch ラッパー
│       ├── create/ update/ delete/   # 同じ4点セット（presenter/ui/hooks/api）
├── detail/                      # 詳細の大元（同じ構造）
└── shared/                      # 画面内共有（list/detail 両方が使う。任意）

src/shared/components/
├── ui/                          # Button, Input, Modal, Select 等（shadcn/ui）
├── layouts/                     # AppLayout, Sidebar
└── shared/                      # PageHeader, EmptyState, PageLoading
```

## アーキテクチャ

- **ルート要素は薄い shell**: `src/pages/**` は `components/pages/` の `index.tsx` を呼ぶだけ。ロジック・useState を書かない
- **index / template / presenter パターンで分離**
  - `index.tsx` = **Container**: 画面の hooks（TanStack Query / mutation / UI 状態）を呼び、`template` に props で渡す
  - `template.tsx` = **Layout**: props を受けて presenter + modal を配置（`React.memo`）。hook は呼ばない
  - `presenter.tsx` = **UI 組み立て**: `ui/` の部品を集約して JSX を返す（**useState / useEffect 禁止**。props で受ける）
  - 描画ネストは `index.tsx > template.tsx > presenter.tsx > ui/`。単一 presenter の簡素な画面は template 省略可
- コンポーネントはアロー関数 + `export const` で統一。戻り値型を明示
- データ取得は **TanStack Query**（`hooks/` の `useGet*`）。presenter / 部品内で fetch を直書きしない。fetch は操作配下の `api/`（openapi-fetch ラッパー）に書く
- 画面遷移は React Router の `<Link to>` / `useNavigate`（`next/link` / `next/navigation` は使わない）
- **画面（domain）間の相互 import 禁止**。共通化は `src/shared/`（横断）か `components/pages/{domain}/shared/`（画面内）へ

## ドキュメント更新

画面仕様・ルーティングを変更した場合 → `docs/development/screens.md` を更新すること
