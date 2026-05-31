# アーキテクチャ設計

**更新日**: 2026-05-31
**対象スタック**: Vite + React Router v7 + TanStack Query + Hono + Drizzle + Turso + Better Auth + Spec-first OpenAPI

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの src/ ディレクトリ設計とレイヤー責務を定義する。他の docs（database / api-routes / auth 等）はこの設計を前提に記述する。

旧スタック（Next.js + Prisma + Supabase）からの段階的移行は #482 関連 Issue で進行中。

---

## 1. 設計原則

Colocation + Features + 責務分離 の 3 原則を **維持**。Web フロント（Vite）と API（Hono Worker）を同一リポジトリに同居させる。

| 原則 | 説明 |
|------|------|
| **Colocation（近接配置）** | 使う場所の近くにファイルを置く |
| **Features（機能単位分割）** | 「認証に関わるものは全て `features/auth/` にある」状態 |
| **責務分離** | データ取得(hooks)・状態管理(Container)・表示(Presenter)を明確に分ける |

### 基本ルール

1. **`routes/` はルーティングのみ** — route component は features を呼ぶ薄い shell
2. **`features/` が主役** — 機能固有の components / hooks / types を凝集する
3. **`shared/` は汎用のみ** — Button, Input 等のビジネスロジックなしパーツ + Provider 群
4. **`external/` は外部連携** — API クライアント (openapi-fetch)、DB (Drizzle)、Auth (Better Auth)
5. **`server/` は API（Hono）** — API ルート定義と純粋ロジックを置く
6. **`api-spec/` は API の Source of Truth** — OpenAPI YAML から各種クライアントを生成
7. **Container/Presenter パターン** — hooks と JSX を分離する

### 依存方向（一方向）

```
routes/ → features/ → shared/ & lib/
features/ → external/api-client/   (OpenAPI 生成型 + openapi-fetch)

server/routes/ → server/_logic/ → external/db/ & external/auth/ & lib/
```

- **features 間の相互 import は禁止**。共通化するものは `shared/` に引き上げる
- **server/ と features/ の相互参照は禁止**（Web と API は同居するが完全分離）
- `eslint-plugin-boundaries` で依存方向を静的に検査する

---

## 2. ディレクトリ構成

```
project root/
├── api-spec/
│   └── openapi.yaml                        # Spec-first API 仕様（Source of Truth）
│
├── drizzle/                                # Drizzle migration ファイル群
│   ├── 0000_initial.sql
│   └── ...
│
├── src/
│   ├── routes/                             # React Router v7 (Library mode)
│   │   ├── (authenticated)/                # 認証必須グループ + AppLayout
│   │   │   ├── tasks.tsx                   #   /tasks
│   │   │   ├── goals/
│   │   │   │   ├── index.tsx               #   /goals
│   │   │   │   └── $id.tsx                 #   /goals/:id
│   │   │   ├── insights.tsx
│   │   │   ├── review/
│   │   │   │   ├── index.tsx
│   │   │   │   └── $id.tsx
│   │   │   ├── settings.tsx
│   │   │   └── _layout.tsx                 # 認証ガード + AppLayout
│   │   ├── (guest)/                        # 認証不要（ログイン済なら /tasks へ）
│   │   │   ├── login.tsx
│   │   │   ├── signup.tsx
│   │   │   └── _layout.tsx
│   │   ├── (onboarding)/                   # 認証必須・AppLayout なし
│   │   │   ├── onboarding.tsx
│   │   │   └── _layout.tsx
│   │   ├── (public)/                       # 完全公開
│   │   │   ├── index.tsx                   # LP
│   │   │   ├── terms.tsx
│   │   │   └── privacy.tsx
│   │   └── root.tsx                        # ルートレイアウト（Provider 配置）
│   │
│   ├── server/                             # Hono Worker（API）
│   │   ├── index.ts                        # Hono アプリエントリ
│   │   ├── middleware/
│   │   │   ├── auth.ts                     # Better Auth セッション検証
│   │   │   ├── db.ts                       # per-request Drizzle Client
│   │   │   ├── cache.ts                    # Cache-Control ヘッダ
│   │   │   └── error.ts                    # エラーハンドリング
│   │   ├── routes/                         # endpoint 別ハンドラ
│   │   │   ├── auth.ts                     #   /api/auth/*（Better Auth）
│   │   │   ├── me.ts
│   │   │   ├── insights.ts
│   │   │   ├── weekly-reviews.ts
│   │   │   ├── settings.ts
│   │   │   ├── onboarding.ts
│   │   │   ├── goals.ts
│   │   │   ├── tasks.ts
│   │   │   ├── time-entries.ts
│   │   │   └── pomodoro-schedules.ts
│   │   ├── _logic/                         # 純粋ロジック関数（drizzle を引数で受け取る）
│   │   │   ├── insights/
│   │   │   ├── weekly-reviews/
│   │   │   ├── goals/
│   │   │   ├── tasks/
│   │   │   └── ...
│   │   └── better-auth.ts                  # Better Auth インスタンス（Drizzle adapter）
│   │
│   ├── features/                           # 機能単位（Web フロント）
│   │   ├── {feature}/                      # 単一画面の feature
│   │   │   ├── types/                      #   ドメイン型・enum（openapi-types 派生 or 独自）
│   │   │   │   └── {domain}.ts
│   │   │   ├── api/                        #   openapi-fetch クライアント呼び出し
│   │   │   │   └── {feature}.ts            #     fetchX / createX / updateX / deleteX
│   │   │   ├── lib/                        #   純粋ユーティリティ（DOM API 禁止）
│   │   │   ├── hooks/
│   │   │   │   ├── query/                  #   TanStack useQuery ラッパー
│   │   │   │   └── mutation/               #   useMutation ラッパー
│   │   │   └── components/
│   │   │       ├── client/                 #   Container/Presenter パターン
│   │   │       │   └── Xxx/
│   │   │       │       ├── XxxContainer.tsx
│   │   │       │       └── XxxPresenter.tsx
│   │   │       └── ui/                     #   Presenter の部品パーツ
│   │   │           └── {domain}/
│   │   │               ├── PartA.tsx
│   │   │               └── PartB.tsx
│   │   │
│   │   ├── {feature}/                      # list/detail パターンを持つ feature
│   │   │   ├── types/
│   │   │   ├── list/                       #   一覧画面
│   │   │   │   ├── hooks/{query,mutation}/
│   │   │   │   └── components/client/
│   │   │   └── detail/                     #   詳細画面
│   │   │       ├── hooks/{query,mutation}/
│   │   │       └── components/{client,ui}/
│   │   │
│   │   ├── tasks/                          # タスク管理・カンバン
│   │   ├── goals/                          # ゴール（list/detail）
│   │   ├── insights/                       # インサイト・統計
│   │   ├── reviews/                        # 週次レビュー（list/detail）
│   │   ├── settings/                       # 設定
│   │   ├── auth/                           # 認証フォーム
│   │   ├── landing-page/                   # LP
│   │   └── pomodoro-timer/                 # ポモドーロタイマー
│   │
│   ├── shared/                             # 汎用リソース
│   │   ├── components/
│   │   │   ├── ui/                         #   shadcn/ui Button, Input, Modal 等
│   │   │   ├── layouts/                    #   AppLayout, Sidebar
│   │   │   └── shared/                     #   PageHeader, EmptyState 等
│   │   ├── providers/
│   │   │   ├── AuthProvider.tsx
│   │   │   └── QueryProvider.tsx           #   TanStack Query Provider
│   │   ├── hooks/
│   │   │   └── useAuth.ts
│   │   ├── types/
│   │   └── lib/
│   │
│   ├── external/                           # 外部連携層
│   │   ├── api-client/
│   │   │   ├── client.ts                   #   openapi-fetch インスタンス + 認証ヘッダ設定
│   │   │   └── generated/                  #   openapi-generator 出力（.gitignore 対象）
│   │   ├── db/
│   │   │   └── drizzle.ts                  #   Drizzle スキーマ + テーブル定義
│   │   └── auth/
│   │       └── better-auth.ts              #   Better Auth クライアント（Web 用）
│   │
│   ├── lib/                                # 汎用ユーティリティ
│   │   ├── date.ts
│   │   ├── errors.ts
│   │   └── utils.ts
│   │
│   ├── constants/
│   ├── styles/
│   └── test/                               # グローバルセットアップとユーティリティのみ
│
├── vite.config.ts                          # Vite 設定（Web フロント）
├── wrangler.toml                           # Hono Worker 設定
└── drizzle.config.ts                       # Drizzle 設定
```

---

## 3. 各レイヤーの責務

| レイヤー | 責務 | 含むもの | 含まないもの |
|---------|------|---------|------------|
| **routes/** | ルーティング、route guard | 認証チェック、Outlet、features を呼ぶ薄い shell | features の中身、useState |
| **features/api/** | API クライアント呼び出し（純粋 async 関数） | openapi-fetch を呼ぶ薄いラッパ | hook の概念、JSX |
| **features/lib/** | 純粋ユーティリティ（DOM API 禁止） | 計算関数、データ変換 | fetch、hook、`window` `document` |
| **features/hooks/query/** | TanStack Query の useQuery ラッパ | `useGet*.ts` — api/ の fetcher を `useQuery` で包む | fetch を直接書く、JSX |
| **features/hooks/mutation/** | 複雑な useMutation（楽観的更新等） | `useTaskMutations` 等 | 単純 mutation（→ api/ + Container 直接呼びで OK） |
| **features/components/client/Container** | Hook と Presenter の接続 | hook 呼び出し、Presenter への props 渡し | ロジック、直接 fetch |
| **features/components/client/Presenter** | JSX 描画のみ | props、条件分岐、イベントハンドラ呼び出し | useState, useEffect, fetch |
| **features/components/ui/** | Presenter の部品パーツ | 純粋な UI コンポーネント | hook、状態管理 |
| **features/types/** | ドメイン型・enum | 型定義 | ロジック、JSX |
| **server/routes/** | Hono のルート定義 | endpoint ハンドラ、middleware 適用 | ビジネスロジック（→ _logic/） |
| **server/_logic/** | 純粋ロジック関数（Drizzle Client を引数で受ける） | 集計、変換、複雑な処理 | Hono の Context、HTTP |
| **server/middleware/** | Hono middleware | auth、DB、cache、error | endpoint 固有のロジック |
| **external/api-client/** | OpenAPI 生成クライアント + ラッパ | openapi-fetch クライアントの初期化 | endpoint 固有のロジック |
| **external/db/** | Drizzle スキーマ | テーブル定義、リレーション | クエリ実装（→ server/_logic/） |
| **external/auth/** | Better Auth クライアント | セッション取得・更新 | UI |
| **shared/components/ui/** | shadcn/ui コンポーネント | Button, Input 等 | 機能固有のロジック |

### hooks の命名規則

| ディレクトリ | ファイル命名 | 関数命名 |
|------------|-----------|---------|
| `api/{feature}.ts` | `fetch{Resource}` (取得) | `fetchGoals` |
| `api/{feature}.ts` | `create{Resource}` (作成、hook 不要) | `createGoal` |
| `api/{feature}.ts` | `update{Resource}` (更新、hook 不要) | `updateGoal` |
| `api/{feature}.ts` | `delete{Resource}` (削除、hook 不要) | `deleteGoal` |
| `hooks/query/` | `useGet{Resource}.ts` | `useGet{Resource}` |
| `hooks/mutation/` | `use{Domain}Mutations.ts` (state 持つ場合のみ) | `useTaskMutations` |

### データフロー（Web）

```
routes/(authenticated)/goals/index.tsx       # 薄い shell（GoalsListContainer を呼ぶだけ）
  → features/goals/list/components/client/
      GoalsListContainer.tsx                  # hooks 呼び出し
         |
       features/goals/list/hooks/query/
         useGetGoals.ts                       # TanStack useQuery + openapi-fetch
         |
       features/goals/list/hooks/mutation/
         useCreateGoal.ts                     # TanStack useMutation
         |
       GoalsListPresenter.tsx                 # props → JSX
         |
       features/goals/list/components/ui/
         GoalCard.tsx 等
```

### データフロー（API）

```
src/server/routes/goals.ts                    # Hono ルート定義
  → middleware/auth.ts                        # Better Auth セッション → c.set("userId")
  → middleware/db.ts                          # Drizzle Client → c.set("db")
  → server/_logic/goals/fetch-goals.ts        # 純粋関数（drizzle を引数で受け取る）
       |
       external/db/drizzle.ts                 # スキーマ参照
```

### list/detail パターン

一覧画面と詳細画面を持つ feature（goals, reviews）では、`list/` と `detail/` サブディレクトリで画面単位にグループ化する。

```
features/goals/
├── types/          # feature 全体で共有（list/detail 両方から参照）
├── list/           # 一覧画面 (/goals)
│   ├── hooks/{query,mutation}/
│   └── components/client/GoalsList/
└── detail/         # 詳細画面 (/goals/:id)
    ├── hooks/{query,mutation}/
    └── components/
        ├── client/
        │   ├── GoalDetailContainer.tsx
        │   └── GoalDetailPresenter.tsx
        └── ui/
            ├── goal/           # GoalDetailDrawer, GoalFormModal
            └── task/           # TaskDetailDrawer, TaskFormModal
```

**ルール**:
- `types/` は feature ルートに置き、list/detail 両方から `../../types/` で参照する
- 共有コンポーネント（例: GoalFormModal）は主に使用する側（detail）に配置し、他方（list）からは相対パスで import する
- 同名の hook（useUpdateGoal 等）が list/detail 両方に存在してよい（画面ごとの独立性を優先）

---

## 4. パスエイリアス

```typescript
// tsconfig.json
"@/*":         ["./src/*"]
"@shared/*":   ["./src/shared/*"]
"@external/*": ["./src/external/*"]
"@constants/*":["./src/constants/*"]
"@features/*": ["./src/features/*"]
"@lib/*":      ["./src/lib/*"]
"@server/*":   ["./src/server/*"]
"@routes/*":   ["./src/routes/*"]
"@test/*":     ["./src/test/*"]
"@apispec/*":  ["./api-spec/*"]
```

---

## 5. レイヤー境界ルール

`eslint-plugin-boundaries` で依存方向を静的に検査する。

| レイヤー | パス | 参照できる先 |
|---------|------|-------------|
| routes | `src/routes/**` | features, shared, lib, external/api-client, external/auth |
| features | `src/features/**` | shared, lib, constants, external/api-client |
| shared | `src/shared/**` | lib, external/api-client, external/auth |
| server | `src/server/**` | lib, external/db, external/auth/(better-auth インスタンス) |
| external | `src/external/**` | lib |
| lib | `src/lib/**` | なし |

| 禁止ルール | 理由 |
|-----------|------|
| features → external/db | DB 直接参照禁止。API 経由で取得 |
| features → server | Web と API の分離 |
| server → features, shared, routes | API は Web 層を参照しない |
| features → external/auth の server インスタンス | クライアント側専用に分離 |

---

## 6. テスト戦略（コロケーション方式）

対象ファイルと同じ階層に `.test.ts(x)` を配置する。

| 対象 | テストファイル配置 |
|------|-----------------|
| features/hooks/query | `hooks/query/useGetGoals.test.ts` |
| features/hooks/mutation | `hooks/mutation/useCreateGoal.test.ts` |
| Presenter | `GoalsList/GoalsListPresenter.test.tsx` |
| server/routes | `server/routes/goals.test.ts` |
| server/_logic | `server/_logic/insights/compute-best-day.test.ts` |
| shared/lib | `shared/lib/utils.test.ts` |

`src/test/` にはグローバルセットアップとユーティリティのみ配置する。

詳細は [testing.md](./testing.md) を参照。

---

## 7. ルーティング（React Router v7 Library mode）

### route guard

認証チェックは `_layout.tsx` で行う:

| Layout | ガード内容 |
|---|---|
| `routes/(authenticated)/_layout.tsx` | 未認証 → /login、未 onboarded → /onboarding |
| `routes/(guest)/_layout.tsx` | 認証済 → /tasks |
| `routes/(onboarding)/_layout.tsx` | 未認証 → /login、onboarded 済 → /tasks |
| `routes/(public)/_layout.tsx` | ガードなし |

詳細は [screens.md](./screens.md) を参照。

---

## 8. 認証

- **Better Auth**（Hono 統合 + Drizzle adapter）
- Web は Cookie ベース、Mobile（将来）は Bearer Token
- `(authenticated)/_layout.tsx` で `useAuth()` 経由でセッション確認 → 未認証なら `/login` へ
- 詳細は [auth.md](./auth.md) と [better-auth-setup.md](./better-auth-setup.md) を参照

---

## 9. 推奨ライブラリ

| カテゴリ | ライブラリ | 用途 |
|---------|-----------|------|
| Web フレームワーク | Vite + React 19 | バンドラ + UI |
| ルーティング | React Router v7 (Library mode) | クライアントルーティング |
| 状態管理 | TanStack Query | API キャッシュ・revalidate |
| UI | shadcn/ui + Tailwind v4 | UI コンポーネント |
| フォーム | React Hook Form + Valibot | フォームバリデーション |
| トースト | Sonner | 通知表示 |
| アイコン | react-icons (Phosphor) | アイコン |
| API server | Hono | Cloudflare Workers 上の API |
| API validator | Valibot | リクエスト/レスポンス検証 |
| DB | Turso (libSQL) + Drizzle | データベース + ORM |
| 認証 | Better Auth | セッション + OAuth |
| API クライアント生成 | openapi-generator + openapi-fetch | OpenAPI から各言語 SDK 生成 |

---

## 10. 旧スタックからの移行マッピング

| 旧 | 新 |
|---|---|
| `src/app/(authenticated)/tasks/page.tsx` | `src/routes/(authenticated)/tasks.tsx` |
| `src/app/(authenticated)/layout.tsx` | `src/routes/(authenticated)/_layout.tsx` |
| `src/app/api/goals/route.ts` | `src/server/routes/goals.ts` |
| `src/external/dto/goal/goal.dto.ts` | `api-spec/openapi.yaml` 内の `Goal` schema |
| `src/external/client/db/prisma.ts` | `src/external/db/drizzle.ts` |
| `src/external/client/supabase/` | `src/external/auth/better-auth.ts` |
| `src/lib/api-auth.ts` (requireAuth) | `src/server/middleware/auth.ts` |
| `src/shared/hooks/useQuery.ts`（自前） | `@tanstack/react-query` の `useQuery` |
| `features/{X}/components/server/XxxPageTemplate.tsx` | 削除（SPA なので不要） |

---

## 関連ドキュメント

- [database.md](./database.md) — Drizzle + Turso スキーマ・migration
- [api-routes.md](./api-routes.md) — Hono ルート定義パターン
- [openapi-workflow.md](./openapi-workflow.md) — Spec-first フロー
- [auth.md](./auth.md) — 認証フロー全体像
- [better-auth-setup.md](./better-auth-setup.md) — Better Auth セットアップ手順
- [state-and-hooks.md](./state-and-hooks.md) — TanStack Query パターン
- [screens.md](./screens.md) — React Router v7 routing 構造
- [testing.md](./testing.md) — Vitest + Hono Test + Drizzle テスト戦略
