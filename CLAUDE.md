# CLAUDE.md — Growvie

必ず日本語で回答してください。

---

## セキュリティルール

- **`.env*` ファイル（`.env.example` を除く）を絶対に読み込まないこと**
  - `Read` / `cat` / `head` / `grep` 等で `.env`、`.env.development`、`.env.production`、`.env.local` の中身を参照してはならない
  - 環境変数の値（API キー・シークレット・パスワード等）をコンテキストに取り込まない
  - 環境変数のキー名を確認したい場合は `.env.example` のみ参照すること
- **シークレット情報をコード・コミットメッセージ・PR 本文に含めないこと**

---

## プロジェクト概要

個人向けタイムトラッキング × 振り返りアプリ「Growvie」。
集中して振り返り、成長する — Grow（成長）+ Vie（仏語: 人生）の造語。ポモドーロで集中 → 振り返り → 成長のループを回す。

| 項目                 | 内容                                                    |
| -------------------- | ------------------------------------------------------- |
| Web フロント         | Vite + React 19 + React Router v7（Library mode / SPA） |
| 状態管理             | TanStack Query                                          |
| API                  | Hono on Cloudflare Workers                              |
| 言語                 | TypeScript                                              |
| スタイリング         | Tailwind CSS v4                                         |
| UIライブラリ         | shadcn/ui                                               |
| DB                   | Turso (libSQL)                                          |
| ORM                  | Drizzle ORM                                             |
| バリデーション       | Valibot                                                 |
| API 仕様             | Spec-first OpenAPI（`api-spec/openapi.yaml`）+ openapi-fetch |
| 認証                 | Better Auth (Google OAuth)                              |
| パッケージマネージャ | npm                                                     |

> **Phase 3 (#482) で上記の新スタックへ移行済み。** 旧スタック（Next.js / Prisma / Supabase / Sentry）のコードは撤去済み。**本ドキュメントと `docs/` は新スタックを正**とする。

Issue は https://github.com/masahiro96848/pomovue/issues で管理する。

---

## ディレクトリ構成

詳細: `docs/development/architecture.md`

---

## アーキテクチャ原則

### 依存方向（一方向）

```
pages/ → components/pages/ → shared/ & lib/
components/pages/ → external/api-client/   (openapi-fetch + 生成型)
server/routes/ → server/_logic/ → external/db/ & external/auth/ & lib/
```

- **画面（components/pages/{domain}）間の相互 import は禁止**。共通化するものは `shared/` に引き上げる
- **server/（API）と components/pages/（Web）の相互参照は禁止**（同一リポジトリだが完全分離）
- `src/pages/**` は `components/pages/` の `index.tsx` を呼ぶ薄い shell（ロジックを書かない）

### index / template / presenter パターン

画面（domain × list/detail）を `src/components/pages/{domain}/{list,detail}/` に凝集し、状態・配置・表示を3ファイルに分離する。

| 役割      | 責務                                   | 配置                                          |
| --------- | -------------------------------------- | --------------------------------------------- |
| index     | hooks 呼び出し + 状態管理（Container） | `{screen}/index.tsx`                          |
| template  | presenter + modal を配置（React.memo） | `{screen}/template.tsx`                        |
| presenter | props → JSX（`ui/` 部品を集約）        | `{screen}/components/{op}/presenter.tsx`       |

操作（`{op}` = list/create/update/delete）配下に `presenter.tsx` + `ui/` + `hooks/` + `api/` を凝集する。

### 認証

- Better Auth（Google OAuth）でセッション管理。Web は Cookie、Mobile（将来）は Bearer Token
- API（Hono）は `auth` middleware でセッション検証 → `c.set("userId", ...)`
- 詳細は `docs/development/auth.md` / `docs/development/better-auth-setup.md`

---

## コーディング規約（要約）

詳細: `docs/development/coding-standards.md`

### 命名規則

| 種別               | 規則                      | 例                |
| ------------------ | ------------------------- | ----------------- |
| コンポーネント     | PascalCase                | `TimerCard.tsx`   |
| フック             | camelCase + `use`         | `useGetGoals.ts`  |
| ディレクトリ       | kebab-case                | `pomodoro-timer/` |
| 定数               | SCREAMING_SNAKE_CASE      | `MAX_TASK_COUNT`  |
| 真偽値             | is/has/can プレフィックス | `isLoading`       |
| イベント（定義側） | handle プレフィックス     | `handleSubmit`    |
| イベント（props）  | on プレフィックス         | `onSubmit`        |

### 必須ルール

- `useState` には**常に型パラメータを明示**する（`useState<string>("")`）
- 関数・フックの**戻り値型を明示**する
- コンポーネント・hook・Hono ルートはアロー関数 + `export const` で統一
- import 順序: react → 外部 → `@shared/` → 相対パス（空行で区切る）

### 命名の原則

- 変数名・関数名は **名前だけで意図が分かる** ように（`isActive` → `isTimerRunning`）
- 真偽値は `is/has/can` + **何の状態かを必ず明示**
- 略語を避け、否定形の二重否定を禁止

### 条件分岐の可読性

- `&&`/`||` が3つ以上 → 述語関数か名前付き変数に切り出す
- `else if` は原則使わず `if + return` でフラット化
- JSX の三項演算子ネストは1段まで（超えたら変数かコンポーネントに分離）
- ガード節は関数の先頭にまとめる

---

## 開発コマンド

```bash
npm run dev          # Web 開発サーバー起動（Vite）
npm run build        # プロダクションビルド
npm run lint         # Prettier 整形（server/external、自動修正あり）
npm run lint:check   # Prettier チェック（CI と同じ、修正なし）
npm run typecheck    # TypeScript 型チェック
npm run test:ci      # テスト（CI と同じ 1 回実行）
npm run db:generate  # Drizzle migration SQL 生成
npm run db:migrate   # ローカル DB にマイグレーション適用
npm run db:studio    # Drizzle Studio で DB 閲覧
make help            # Makefile コマンド一覧
```

> dev サーバーのポート・script 名の細部は PoC（#484）で確定。DB 系コマンドは `docs/development/database.md` を正とする。

### コミット前の検証（必須）

**コミット前に必ず以下を実行すること:**

```bash
npm run lint:check   # CI と同じ lint チェック（prettier --check）
npm run typecheck    # 型チェック
npm run test:ci      # テスト
```

> **注意**: `npm run lint` は `--fix` / `--write` で自動修正するためエラーが見えない。
> CI は `npm run lint:check`（`prettier --check`）で差異をエラー扱いする。
> **必ず `lint:check` を使うこと。**

---

## ブランチ命名

`phase{nn}/issue-{番号}-{説明}`（例: `phase01/issue-66-tasks-table`）

---

## ドキュメント更新ルール

**コードを変更した場合、必ず関連する docs ファイルも更新すること。**

| 変更内容                           | 更新するドキュメント                                       |
| ---------------------------------- | ---------------------------------------------------------- |
| 新機能の追加                       | `docs/overview/product-requirements.md`                    |
| API エンドポイントの追加・変更     | `api-spec/openapi.yaml`（Source of Truth）→ `docs/development/api-routes.md` |
| 技術スタック・アーキテクチャの変更 | `docs/overview/system-architecture.md`                     |
| DB スキーマの変更                  | `docs/development/database.md` / `drizzle-conventions.md`  |
| アーキテクチャの変更               | `docs/development/architecture.md`                         |
| 画面仕様の変更                     | `docs/development/screens.md`                              |

---

## ドキュメント一覧

| パス                                    | 内容                     |
| --------------------------------------- | ------------------------ |
| `docs/overview/product-requirements.md` | PRD                      |
| `docs/overview/system-architecture.md`  | アーキテクチャ設計書     |
| `docs/overview/infrastructure.md`       | インフラ設計書           |
| `docs/overview/guidelines.md`           | 開発ガイドライン         |
| `docs/overview/monetization.md`         | 有料化設計（Freemium・価格・Stripe。親 issue #551） |
| `docs/development/architecture.md`      | ディレクトリ設計         |
| `docs/development/frontend-component-design.md` | フロントエンド コンポーネント設計（index/template/presenter 解説） |
| `docs/development/coding-standards.md`  | コーディング規約（詳細） |
| `docs/development/database.md`          | DB 設計・Drizzle + Turso |
| `docs/development/drizzle-conventions.md` | Drizzle スキーマ・命名・migration 規約 |
| `docs/development/api-routes.md`        | API 設計（Hono + OpenAPI） |
| `docs/development/openapi-workflow.md`  | Spec-first OpenAPI・型生成フロー |
| `docs/development/auth.md`              | 認証・認可               |
| `docs/development/better-auth-setup.md` | Better Auth セットアップ手順 |
| `docs/development/state-and-hooks.md`   | 状態管理・フック設計     |
| `docs/development/design-system.md`     | デザインシステム         |
| `docs/development/testing.md`           | テスト方針               |
| `docs/development/screens.md`           | 画面仕様                 |
| `docs/development/pomodoro-timer.md`    | ポモドーロタイマー仕様   |
| `docs/development/infrastructure/environments.md` | 環境構成           |
| `docs/development/infrastructure/poc-results.md` | PoC（#484）検証結果・本実装判断 |
| `docs/development/infrastructure/migration-guide.md` | マイグレーションガイド |
| `docs/development/infrastructure/release-checklist.md` | リリース動作確認チェックリスト |
| `docs/development/growvie-redesign.md` | Redesign 仕様（コンセプト・強み・設計・課題） |
| `docs/development/growvie-redesign.html` | Redesign 仕様（HTML ビジュアル版） |
| `docs/development/growvie-usecase-demo.html` | ユースケースデモ（全画面フロー） |
| `docs/development/growvie-weekly-plan.md` | 来週の計画（/plan）仕様（#552） |
| `docs/development/growvie-monetization.html` | 有料化戦略（HTML ビジュアル版） |

---

## 環境変数

`.env.example` を参照。
