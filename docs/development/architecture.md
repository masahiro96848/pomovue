# アーキテクチャ設計

**更新日**: 2026-05-16

---

## 1. 設計原則

Colocation + Features + 責務分離 の 3 原則で構成する。

| 原則 | 説明 |
|------|------|
| **Colocation（近接配置）** | 使う場所の近くにファイルを置く。関連コードが 1 箇所にまとまる |
| **Features（機能単位分割）** | 「認証に関わるものは全て `features/auth/` にある」状態を作る |
| **責務分離** | データ取得(hooks)・状態管理(Container)・表示(Presenter)を明確に分ける |

### 基本ルール

1. **`app/` はルーティングのみ** — `page.tsx` は RSC テンプレートを呼ぶだけ
2. **`features/` が主役** — 機能固有の components / hooks / types を凝集する
3. **`shared/` は汎用のみ** — Button, Input 等のビジネスロジックなしパーツ + AuthProvider
4. **`external/` は外部連携** — DB, Supabase, DTO(Zod スキーマ)を一元管理
5. **Container/Presenter パターン** — hooks と JSX を分離する

### 依存方向（一方向）

```
app/ → features/ → shared/ & lib/
api-routes/ → external/ & lib/
```

- **features 間の相互 import は原則禁止**。共通で使うものは `shared/` に引き上げる
- `eslint-plugin-boundaries` で依存方向を静的に検査する

---

## 2. ディレクトリ構成

```
src/
├── app/
│   ├── (authenticated)/                 # 認証必須ページ
│   │   ├── tasks/page.tsx               #   TasksPageTemplate を呼ぶだけ
│   │   ├── goals/
│   │   │   ├── page.tsx                 #   GoalsPageTemplate を呼ぶだけ
│   │   │   └── [id]/page.tsx            #   GoalDetailPageTemplate を呼ぶだけ
│   │   ├── insights/page.tsx
│   │   ├── review/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── layout.tsx                   #   AuthProvider + PomodoroProvider + AppLayout
│   │   └── error.tsx
│   ├── (guest)/                         # 認証不要ページ
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── page.tsx                     #   LP
│   │   └── layout.tsx
│   ├── api/                          # API Route（REST エンドポイント）
│   └── layout.tsx                       # ルートレイアウト（フォント, Toaster）
│
├── features/                            # 機能単位で凝集
│   ├── {feature}/                       # 単一画面の feature
│   │   ├── types/                       #   ドメイン型・enum
│   │   │   └── {domain}.ts
│   │   ├── api/                         #   API ラッパー（純粋 async 関数）
│   │   │   └── {feature}.ts             #     fetchX / createX / updateX / deleteX
│   │   ├── lib/                         #   純粋ユーティリティ（任意）
│   │   ├── hooks/
│   │   │   ├── query/                   #   useGet*.ts — useQuery + state 管理
│   │   │   └── mutation/                #   state を持つ複雑 mutation のみ
│   │   └── components/
│   │       ├── server/                  #   RSC テンプレート
│   │       │   └── XxxPageTemplate.tsx
│   │       ├── client/                  #   Container/Presenter パターン
│   │       │   └── Xxx/
│   │       │       ├── index.ts
│   │       │       ├── XxxContainer.tsx
│   │       │       └── XxxPresenter.tsx
│   │       └── ui/                      #   Presenter の部品パーツ
│   │           └── {domain}/            #     機能ドメインごとにサブディレクトリ
│   │               ├── PartA.tsx
│   │               └── PartB.tsx
│   │
│   ├── {feature}/                       # list/detail パターンを持つ feature
│   │   ├── types/                       #   feature 全体で共有するドメイン型
│   │   ├── fetchers/                    #   レガシー（将来廃止）
│   │   ├── list/                        #   一覧画面
│   │   │   ├── hooks/
│   │   │   │   ├── query/
│   │   │   │   └── mutation/
│   │   │   └── components/
│   │   │       ├── server/
│   │   │       └── client/
│   │   └── detail/                      #   詳細画面
│   │       ├── hooks/
│   │       │   ├── query/
│   │       │   └── mutation/
│   │       └── components/
│   │           ├── server/
│   │           └── client/
│   │
│   ├── tasks/                           # タスク管理・カンバンボード
│   ├── goals/                           # ゴール管理（list/detail パターン）
│   ├── insights/                        # インサイト・統計
│   ├── reviews/                         # 週次レビュー（list/detail パターン）
│   ├── settings/                        # 設定
│   ├── auth/                            # 認証
│   ├── landing-page/                    # ランディングページ
│   └── pomodoro-timer/                  # ポモドーロタイマー（PomodoroContext）
│
├── shared/                              # アプリ全体で使う汎用リソース
│   ├── components/
│   │   ├── ui/                          #   Button, Input, Modal 等
│   │   ├── layouts/                     #   AppLayout, Sidebar
│   │   └── shared/                      #   PageHeader, EmptyState 等
│   ├── providers/
│   │   └── AuthProvider.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useQuery.ts                 #   汎用データ取得フック
│   ├── types/
│   │   └── user.ts
│   └── lib/
│       └── utils.ts
│
├── external/                            # 外部連携層
│   ├── dto/                             #   Zod スキーマ + 入出力型（API の契約）
│   │   └── {domain}/{domain}.dto.ts
│   ├── client/
│   │   ├── db/prisma.ts                 #   Prisma Client
│   │   └── supabase/                    #   Supabase 設定
│   ├── handler/
│   │   └── auth/auth.server.ts
│   ├── service/                         #   将来：ビジネスロジック層
│   └── repository/                      #   将来：DB 抽象化層
│
├── lib/                                 # サーバー側ユーティリティ
│   ├── api-auth.ts                      #   requireAuth() 認証ヘルパー
│   ├── api-client.ts
│   ├── api-response.ts
│   ├── auth.ts
│   └── errors.ts
│
├── test/                                # セットアップとユーティリティのみ
│   ├── setup.ts
│   └── utils/
│
├── constants/
└── styles/
```

---

## 3. 各レイヤーの責務

| レイヤー | 責務 | 含むもの | 含まないもの |
|---------|------|---------|------------|
| **server/ (RSC テンプレート)** | Server Component。将来 async data prefetch | Client Component のラップ | useState, useEffect |
| **api/** | API ラッパー（純粋 async 関数） | `fetchX`, `createX`, `updateX`, `deleteX` | hook の概念、JSX |
| **lib/** | 純粋ユーティリティ（任意） | localStorage ヘルパー、計算関数 | fetch、hook の概念 |
| **hooks/query/** | useQuery でラップしたデータ取得 hook | `useGet*.ts` — `api/` の fetcher を `useQuery` で包む | fetch を直接書く、JSX |
| **hooks/mutation/** | state を持つ複雑 mutation hook のみ | `useTaskMutations` 等（楽観的更新 + ロールバック） | 単純 fetch だけ（→ `api/` へ） |
| **Container** | Hook と Presenter の接続 | hook 呼び出し、Presenter への props 渡し | ロジック、直接の fetch |
| **Presenter** | JSX 描画のみ | props、条件分岐、イベントハンドラ呼び出し | useState, useEffect, fetch |
| **types/** | ドメイン型・enum | 型定義、enum、union type | ロジック、JSX |
| **external/dto/** | API 契約 | Zod スキーマ + 入出力型 | ビジネスロジック |

### hooks の命名規則

| ディレクトリ | ファイル命名 | 関数命名 |
|------------|-----------|---------|
| `api/{feature}.ts` | `fetch{Resource}` (取得) | `fetchGoals` |
| `api/{feature}.ts` | `create{Resource}` (作成、hook 不要) | `createGoal` |
| `api/{feature}.ts` | `update{Resource}` (更新、hook 不要) | `updateGoal` |
| `api/{feature}.ts` | `delete{Resource}` (削除、hook 不要) | `deleteGoal` |
| `hooks/query/` | `useGet{Resource}.ts` | `useGet{Resource}` |
| `hooks/mutation/` | `use{Domain}Mutations.ts` (state 持つ場合のみ) | `useTaskMutations` |

### データフロー

```
app/(authenticated)/goals/page.tsx               # thin shell
  -> features/goals/list/components/server/
      GoalsPageTemplate.tsx                       # RSC テンプレート
        |
  -> features/goals/list/components/client/
      GoalsList/
        GoalsListContainer.tsx                    # hooks を呼ぶ
          |
        features/goals/list/hooks/query/
          useGetGoals.ts                          # API fetch + 状態管理
        features/goals/list/hooks/mutation/
          useCreateGoal.ts                        # API mutation
          |
        GoalsListPresenter.tsx                    # props -> JSX
```

### list/detail パターン

一覧画面と詳細画面を持つ feature（goals, reviews）では、`list/` と `detail/` サブディレクトリで画面単位にグループ化する。

```
features/goals/
├── types/          # feature 全体で共有（list/detail 両方から参照）
├── fetchers/       # レガシー（将来廃止）
├── list/           # 一覧画面 (/goals)
│   ├── hooks/
│   │   ├── query/
│   │   └── mutation/
│   └── components/
│       ├── server/
│       └── client/GoalsList/
└── detail/         # 詳細画面 (/goals/[id])
    ├── hooks/
    │   ├── query/
    │   └── mutation/
    └── components/
        ├── server/
        ├── client/
        │   ├── GoalDetailContainer.tsx
        │   └── GoalDetailPresenter.tsx
        └── ui/
            ├── goal/           # GoalDetailDrawer, GoalFormModal
            └── task/           # TaskDetailDrawer, TaskFormModal, TaskList*
```

**ルール**:
- `types/` は feature ルートに置き、list/detail 両方から `../../../types/` で参照する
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
"@test/*":     ["./src/test/*"]
```

---

## 5. レイヤー境界ルール

`eslint-plugin-boundaries` で依存方向を静的に検査する。

| レイヤー | パス | 参照できる先 |
|---------|------|-------------|
| app-pages | `src/app/**/page.tsx`, `layout.tsx` | features, shared, lib |
| api-routes | `src/app/api/**` | external, lib |
| features | `src/features/**` | shared, lib, constants, external/dto |
| shared | `src/shared/**` | lib |
| external | `src/external/**` | lib, generated |
| lib | `src/lib/**` | なし |

| 禁止ルール | 理由 |
|-----------|------|
| features → external（dto/ を除く） | API Route 経由で HTTP リクエストする。DTO 型のみ参照可 |
| shared → features | 汎用コンポーネントは機能に依存しない |
| external → features, shared | 外部連携層は上位を参照しない |

---

## 6. テスト戦略（コロケーション方式）

対象ファイルと同じ階層に `.test.ts(x)` を配置する。

| 対象 | テストファイル配置 |
|------|-----------------|
| hooks/query | `hooks/query/useGetGoals.test.ts` |
| hooks/mutation | `hooks/mutation/useCreateGoal.test.ts` |
| Presenter | `GoalsList/GoalsListPresenter.test.tsx` |
| API routes | `app/api/goals/route.test.ts` |
| shared/lib | `shared/lib/utils.test.ts` |

`src/test/` にはグローバルセットアップとユーティリティのみ配置する。

---

## 7. Server Components vs Client Components

| Server Component にする | Client Component にする |
|-------------------------|------------------------|
| ページの初期表示（RSC テンプレート） | タイマー（リアルタイム更新） |
| レイアウト・ナビゲーション | フォーム入力・バリデーション |
| 静的な情報表示 | モーダル・ドロワーの開閉 |
| SEO が必要なコンテンツ | ドラッグ & ドロップ |

---

## 8. 認証

- Supabase Auth（Google OAuth）でセッション管理
- Cookie ベースのセッション（`@supabase/ssr`）
- `(authenticated)/layout.tsx` — AuthProvider + PomodoroProvider + AppLayout
- `(guest)/layout.tsx` — AuthProvider のみ

---

## 9. 推奨ライブラリ

| カテゴリ | ライブラリ | 用途 |
|---------|-----------|------|
| UI | Tailwind CSS v4 + 自作コンポーネント | ベース UI |
| フォーム | React Hook Form + Zod | フォームバリデーション |
| トースト | Sonner | 通知表示 |
| アイコン | react-icons (Phosphor) | アイコン |
