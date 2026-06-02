# アーキテクチャ設計

**更新日**: 2026-06-01
**対象スタック**: Vite + React Router v7 + TanStack Query + Hono + Drizzle + Turso + Better Auth + Spec-first OpenAPI

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの src/ ディレクトリ設計とレイヤー責務を定義する。他の docs（database / api-routes / auth 等）はこの設計を前提に記述する。

旧スタック（Next.js + Prisma + Supabase）からの段階的移行は #482 関連 Issue で進行中。

---

## 1. 設計原則

Colocation + Pages（画面単位分割）+ 責務分離 の 3 原則。Web フロント（Vite）と API（Hono Worker）を同一リポジトリに同居させる。

| 原則 | 説明 |
|------|------|
| **Colocation（近接配置）** | 使う場所の近くにファイルを置く（画面 × 操作の単位で api/hooks/ui を凝集） |
| **Pages（画面単位分割）** | `src/components/pages/{domain}/{list,detail}/` に画面ごとの実装を凝集する |
| **責務分離** | データ取得(hooks)・状態管理(index=Container)・配置(template)・表示(presenter) を明確に分ける |

### 基本ルール

1. **`pages/` はルーティングのみ** — route component は `components/pages/` の `index.tsx` を呼ぶ薄い shell
2. **`components/pages/` が主役** — 画面（domain × list/detail）ごとに components / hooks / api / types を凝集する
3. **`shared/` は汎用のみ** — Button, Input 等のビジネスロジックなしパーツ + Provider 群 + 横断 hook/lib
4. **`external/` は外部連携** — API クライアント (openapi-fetch)、DB (Drizzle)、Auth (Better Auth)
5. **`server/` は API（Hono）** — API ルート定義と純粋ロジックを置く
6. **`api-spec/` は API の Source of Truth** — OpenAPI YAML から型・クライアントを生成
7. **index / template / presenter パターン** — hooks（状態）と配置と JSX を分離する

### 依存方向（一方向）

```
pages/ → components/pages/ → shared/ & lib/
components/pages/ → external/api-client/   (OpenAPI 生成型 + openapi-fetch)

server/routes/ → server/_logic/ → external/db/ & external/auth/ & lib/
```

- **画面（components/pages/{domain}）間の相互 import は禁止**。共通化するものは `shared/` に引き上げる
- **server/ と components/pages/（Web）の相互参照は禁止**（Web と API は同居するが完全分離）
- 依存方向は本ドキュメントの規約として守る（lint プラグインによる静的検査は行わない）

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
│   ├── pages/                              # React Router v7 (Library mode) のルート + page shell
│   │   ├── (authenticated)/                # 認証必須グループ + AppLayout
│   │   │   ├── tasks.tsx                   #   /tasks      → <TasksPage/>
│   │   │   ├── goals/
│   │   │   │   ├── index.tsx               #   /goals      → <GoalsListPage/>
│   │   │   │   └── $id.tsx                 #   /goals/:id  → <GoalDetailPage/>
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
│   │   ├── router.tsx                      # createBrowserRouter（ルートツリー集約）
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
│   │   │   ├── insights/                    #   集計ドメイン: 機能/操作ごとのファイル
│   │   │   ├── weekly-reviews/
│   │   │   ├── goals/                       #   CRUD ドメイン: queries/ + mutations/ + types.ts
│   │   │   ├── tasks/                       #   〃
│   │   │   └── ...
│   │   └── better-auth.ts                  # Better Auth インスタンス（Drizzle adapter）
│   │
│   ├── components/
│   │   └── pages/                          # 画面実装（domain → list/detail → 操作）
│   │       └── {domain}/                   #   例: goals, tasks, reviews
│   │           ├── list/                   #   一覧の大元
│   │           │   ├── index.tsx           #     Container: hooks を呼び template に渡す
│   │           │   ├── template.tsx        #     Layout: presenter + modal を配置（React.memo）
│   │           │   └── components/
│   │           │       ├── list/           #       操作: 一覧表示
│   │           │       │   ├── presenter.tsx   #     UI 組み立て（ui/ を集約）
│   │           │       │   ├── ui/             #     部品（GoalTable, GoalFilter 等）
│   │           │       │   ├── hooks/          #     useGetGoals（useQuery）
│   │           │       │   └── api/            #     openapi-fetch ラッパー
│   │           │       ├── create/         #       操作: 作成（presenter/ui/hooks/api）
│   │           │       ├── update/         #       操作: 更新
│   │           │       └── delete/         #       操作: 削除
│   │           ├── detail/                 #   詳細の大元（同じ構造）
│   │           └── shared/                 #   画面内共有（list/detail 両方が使う。任意）
│   │
│   ├── shared/                             # 汎用リソース（横断）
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
│   │   │   └── generated/                  #   openapi-typescript 出力（.gitignore 対象）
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

> `{domain}` は goals / tasks / insights / reviews / settings 等の画面ドメイン。`{op}`（操作）は `list` / `create` / `update` / `delete` のように画面内の機能単位。各操作に `presenter.tsx` + `ui/` + `hooks/` + `api/` を凝集する。

---

## 3. 各レイヤーの責務

| レイヤー | 責務 | 含むもの | 含まないもの |
|---------|------|---------|------------|
| **pages/** | ルーティング、route guard | 認証チェック、Outlet、`components/pages/` の `index.tsx` を呼ぶ薄い shell | 画面の中身、useState |
| **components/pages/{domain}/{screen}/index.tsx** | Container | hooks（query/mutation/UI 状態）呼び出し、`template` への props 渡し | JSX の組み立て、直接 fetch |
| **components/pages/.../template.tsx** | Layout（配置） | props を受け取り presenter + modal を配置（`React.memo`） | hook 呼び出し、データ取得 |
| **components/pages/.../components/{op}/presenter.tsx** | UI 組み立て | `ui/` の部品を集約し JSX を返す、イベントハンドラ呼び出し | データ取得（hooks から props で受ける） |
| **components/pages/.../components/{op}/ui/** | 表示部品 | 純粋な UI コンポーネント（Table, Filter 等） | hook、状態管理 |
| **components/pages/.../components/{op}/hooks/** | TanStack Query ラッパ | `useGet*`（useQuery）、`use*`（useMutation） | fetch を直接書く、JSX |
| **components/pages/.../components/{op}/api/** | API クライアント呼び出し（純粋 async 関数） | openapi-fetch を呼ぶ薄いラッパ + `throwApiError` | hook の概念、JSX |
| **components/pages/{domain}/shared/** | 画面内共有 | list/detail 両方が使う型・部品・hook | feature 横断の共有（→ shared/） |
| **server/routes/** | Hono のルート定義 | endpoint ハンドラ、middleware 適用 | ビジネスロジック（→ _logic/） |
| **server/_logic/** | 純粋ロジック関数（Drizzle Client を引数で受ける） | 集計、変換、複雑な処理 | Hono の Context、HTTP |
| **server/middleware/** | Hono middleware | auth、DB、cache、error | endpoint 固有のロジック |
| **external/api-client/** | OpenAPI 生成クライアント + ラッパ | openapi-fetch クライアントの初期化 | endpoint 固有のロジック |
| **external/db/** | Drizzle スキーマ | テーブル定義、リレーション | クエリ実装（→ server/_logic/） |
| **external/auth/** | Better Auth クライアント | セッション取得・更新 | UI |
| **shared/components/ui/** | shadcn/ui コンポーネント | Button, Input 等 | 機能固有のロジック |

### index / template / presenter の役割

| ファイル | 役割 | 例 |
|---------|------|----|
| `index.tsx` | **Container**。画面の hooks を全部呼び、`template` に props で渡す | `GoalsListPage` |
| `template.tsx` | **Layout**。props を受けて presenter + 各 modal を配置。`React.memo` でラップ | `GoalsListTemplate` |
| `presenter.tsx` | **UI 組み立て**。`ui/` の部品を集約して JSX を返す。操作ごとに 1 つ | `GoalsListPresenter`（list 操作）, `DeleteGoalPresenter`（delete 操作） |

- 描画のネストは `index.tsx > template.tsx > presenter.tsx > ui/`。データ（props）は上から下へ流れる
- `template.tsx` は presenter / modal を複数並べる画面で使う。単一 presenter で済む簡素な画面は `index.tsx` が直接 `presenter.tsx` を描画してよい（template 省略可）
- **export 名は役割の接尾辞を付ける**（アロー関数 + `export const`）: `index.tsx`→`〇〇Page`、`template.tsx`→`〇〇Template`、`presenter.tsx`→`〇〇Presenter`

### hooks / api の命名規則

| ディレクトリ | ファイル命名 | 関数命名 |
|------------|-----------|---------|
| `components/{op}/api/{resource}.ts` | `fetch{Resource}` (取得) | `fetchGoals` |
| `components/{op}/api/{resource}.ts` | `create/update/delete{Resource}` | `createGoal`, `deleteGoal` |
| `components/{op}/hooks/` | `useGet{Resource}.ts` (useQuery) | `useGetGoals` |
| `components/{op}/hooks/` | `use{Verb}{Domain}.ts` (useMutation) | `useCreateGoal`, `useDeleteGoal` |

### データフロー（Web）

```
src/pages/(authenticated)/goals/index.tsx       # 薄い shell（<GoalsListPage/> を描画するだけ）
  → components/pages/goals/list/index.tsx        # Container: hooks 呼び出し
       │  useGetGoals() / useCreateGoal() / useDeleteGoal() ...
       ↓ props
     components/pages/goals/list/template.tsx    # Layout: presenter + modal を配置（React.memo）
       ↓ props
     components/pages/goals/list/components/list/presenter.tsx   # UI 組み立て
       ↓
     components/pages/goals/list/components/list/ui/GoalTable.tsx 等   # 部品

# hooks/api（list 操作の例）
components/pages/goals/list/components/list/hooks/useGetGoals.ts   # TanStack useQuery
  → components/pages/goals/list/components/list/api/goals.ts       # openapi-fetch ラッパー
```

### データフロー（API）

```
src/server/routes/goals.ts                    # Hono ルート定義
  → middleware/auth.ts                        # Better Auth セッション → c.set("userId")
  → middleware/db.ts                          # Drizzle Client → c.set("db")
  → server/_logic/goals/queries/fetch-goals.ts # 純粋関数（drizzle を引数で受け取る）
       |
       external/db/drizzle.ts                 # スキーマ参照
```

### list / detail パターン

一覧画面と詳細画面を持つ domain（goals, reviews）では、`list/` と `detail/` を画面の大元として分け、その下に操作（list/create/update/delete）を凝集する。

```
components/pages/goals/
├── list/                       # 一覧画面 (/goals)
│   ├── index.tsx               #   Container
│   ├── template.tsx            #   Layout
│   └── components/
│       ├── list/               #   一覧表示（presenter/ui/hooks/api）
│       ├── create/             #   作成
│       └── delete/             #   削除
├── detail/                     # 詳細画面 (/goals/:id)
│   ├── index.tsx
│   ├── template.tsx
│   └── components/
│       ├── info/               #   詳細表示
│       └── update/             #   更新
└── shared/                     # list/detail 両方が使う型・部品・hook（任意）
```

**ルール**:
- domain 横断で共有する型・部品は `components/pages/{domain}/shared/` に置き、list/detail 両方から参照する
- さらに別 domain からも使うものは `src/shared/` に引き上げる（画面間の相互 import 禁止）
- 同名の hook（useUpdateGoal 等）が list/detail 両方の操作配下に存在してよい（画面ごとの独立性を優先）

---

## 4. パスエイリアス

```typescript
// tsconfig.json
"@/*":           ["./src/*"]
"@pages/*":      ["./src/pages/*"]
"@components/*": ["./src/components/*"]
"@shared/*":     ["./src/shared/*"]
"@external/*":   ["./src/external/*"]
"@constants/*":  ["./src/constants/*"]
"@lib/*":        ["./src/lib/*"]
"@server/*":     ["./src/server/*"]
"@test/*":       ["./src/test/*"]
"@apispec/*":    ["./api-spec/*"]
```

---

## 5. レイヤー境界ルール（規約）

依存方向は規約として守る（旧スタックの `eslint-plugin-boundaries` は廃止）。`features/` を廃止し `components/pages/` に一本化したことで、Web 層は domain 単位の凝集に集約され、境界違反はレビューで検出する。

| レイヤー | パス | 参照できる先 |
|---------|------|-------------|
| pages | `src/pages/**` | components/pages, shared, lib, external/api-client, external/auth |
| components/pages | `src/components/pages/**` | shared, lib, constants, external/api-client |
| shared | `src/shared/**` | lib, external/api-client, external/auth |
| server | `src/server/**` | lib, external/db, external/auth/(better-auth インスタンス) |
| external | `src/external/**` | lib |
| lib | `src/lib/**` | なし |

| 禁止ルール | 理由 |
|-----------|------|
| components/pages → external/db | DB 直接参照禁止。API 経由で取得 |
| components/pages → server | Web と API の分離 |
| server → components/pages, shared, pages | API は Web 層を参照しない |
| 画面（domain）間の相互 import | 凝集を保つ。共通化は shared/ へ |

---

## 6. テスト戦略（コロケーション方式）

対象ファイルと同じ階層に `.test.ts(x)` を配置する。

| 対象 | テストファイル配置 |
|------|-----------------|
| 操作の hooks（query） | `components/pages/goals/list/components/list/hooks/useGetGoals.test.ts` |
| 操作の api | `components/pages/goals/list/components/list/api/goals.test.ts` |
| presenter | `components/pages/goals/list/components/list/presenter.test.tsx` |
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
| `pages/(authenticated)/_layout.tsx` | 未認証 → /login、未 onboarded → /onboarding |
| `pages/(guest)/_layout.tsx` | 認証済 → /tasks |
| `pages/(onboarding)/_layout.tsx` | 未認証 → /login、onboarded 済 → /tasks |
| `pages/(public)/_layout.tsx` | ガードなし |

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
| API 型生成 | openapi-typescript + openapi-fetch | OpenAPI から TS 型 + 型安全 fetch |

---

## 10. 旧スタックからの移行マッピング

| 旧 | 新 |
|---|---|
| `src/app/(authenticated)/tasks/page.tsx` | `src/pages/(authenticated)/tasks.tsx` |
| `src/app/(authenticated)/layout.tsx` | `src/pages/(authenticated)/_layout.tsx` |
| `src/app/api/goals/route.ts` | `src/server/routes/goals.ts` |
| `src/features/{X}/...`（feature 単位） | `src/components/pages/{domain}/{list,detail}/...`（画面単位） |
| `features/{X}/components/client/XxxContainer.tsx` | `components/pages/{domain}/{screen}/index.tsx` |
| `features/{X}/components/client/XxxPresenter.tsx` | `components/pages/{domain}/{screen}/components/{op}/presenter.tsx` |
| `features/{X}/components/ui/` | `components/pages/{domain}/{screen}/components/{op}/ui/` |
| `features/{X}/api/` / `hooks/` | `components/pages/{domain}/{screen}/components/{op}/{api,hooks}/` |
| `src/external/dto/goal/goal.dto.ts` | `api-spec/openapi.yaml` 内の `Goal` schema |
| `src/external/client/db/prisma.ts` | `src/external/db/drizzle.ts` |
| `src/external/client/supabase/` | `src/external/auth/better-auth.ts` |
| `src/lib/api-auth.ts` (requireAuth) | `src/server/middleware/auth.ts` |
| `src/shared/hooks/useQuery.ts`（自前） | `@tanstack/react-query` の `useQuery` |
| `features/{X}/components/server/XxxPageTemplate.tsx` | 削除（SPA なので不要） |
| `eslint-plugin-boundaries` | 廃止（境界は規約 + レビューで担保） |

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
