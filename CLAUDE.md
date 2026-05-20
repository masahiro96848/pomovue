# CLAUDE.md — Pomovue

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

個人向けタイムトラッキング × 振り返りアプリ「Pomovue」。
ポモドーロで集中して振り返る — Pomodoro + Review(Vue) の造語。

| 項目                 | 内容                         |
| -------------------- | ---------------------------- |
| フレームワーク       | Next.js 16 (App Router)      |
| 言語                 | TypeScript                   |
| スタイリング         | Tailwind CSS v4              |
| UIライブラリ         | shadcn/ui                    |
| DB                   | Supabase PostgreSQL          |
| ORM                  | Prisma 7                     |
| 認証                 | Supabase Auth (Google OAuth) |
| パッケージマネージャ | npm                          |

Issue は https://github.com/masahiro96848/pomovue/issues で管理する。

---

## ディレクトリ構成

詳細: `docs/development/architecture.md`

---

## アーキテクチャ原則

### 依存方向（一方向）

```
app/ → features/ → shared/ & lib/
api-routes/ → external/ & lib/
```

- **features 間の相互 import は禁止**。共通化するものは `shared/` に引き上げる
- `app/` の `page.tsx` は RSC テンプレートを呼ぶだけ（ロジックを書かない）

### Container/Presenter パターン

| 役割      | 責務                                   | 配置                                 |
| --------- | -------------------------------------- | ------------------------------------ |
| Container | hooks 呼び出し + 状態管理              | `components/client/XxxContainer.tsx` |
| Presenter | props → JSX（useState/useEffect 禁止） | `components/client/XxxPresenter.tsx` |

### 認証

- Supabase Auth（Google OAuth）でセッション管理
- Cookie ベースのセッション（`@supabase/ssr`）
- API Route: `createClient()` → `supabase.auth.getUser()` で認証チェック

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
- Client Component はアロー関数 + `export const` で統一
- `page.tsx` / `layout.tsx` は `export default function`（Next.js 規約）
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
npm run dev          # 開発サーバー起動（http://localhost:3000）
npm run build        # プロダクションビルド
npm run lint         # ESLint + Prettier（自動修正あり）
npm run lint:check   # ESLint + Prettier（CI と同じチェック、修正なし）
npm run typecheck    # TypeScript 型チェック
make help            # Makefile コマンド一覧
```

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

| 変更内容                           | 更新するドキュメント                    |
| ---------------------------------- | --------------------------------------- |
| 新機能の追加                       | `docs/overview/product-requirements.md` |
| API エンドポイントの追加・変更     | `docs/development/api-routes.md`        |
| 技術スタック・アーキテクチャの変更 | `docs/overview/system-architecture.md`  |
| DB スキーマの変更                  | `docs/development/database.md`          |
| アーキテクチャの変更               | `docs/development/architecture.md`      |
| 画面仕様の変更                     | `docs/development/screens.md`           |

---

## ドキュメント一覧

| パス                                    | 内容                     |
| --------------------------------------- | ------------------------ |
| `docs/overview/product-requirements.md` | PRD                      |
| `docs/overview/system-architecture.md`  | アーキテクチャ設計書     |
| `docs/overview/infrastructure.md`       | インフラ設計書           |
| `docs/overview/guidelines.md`           | 開発ガイドライン         |
| `docs/development/architecture.md`      | ディレクトリ設計         |
| `docs/development/coding-standards.md`  | コーディング規約（詳細） |
| `docs/development/database.md`          | DB 設計・Prisma          |
| `docs/development/api-routes.md`        | API Routes 設計          |
| `docs/development/auth.md`              | 認証・認可               |
| `docs/development/state-and-hooks.md`   | 状態管理・フック設計     |
| `docs/development/design-system.md`     | デザインシステム         |
| `docs/development/testing.md`           | テスト方針               |
| `docs/development/screens.md`           | 画面仕様                 |
| `docs/development/pomodoro-timer.md`    | ポモドーロタイマー仕様   |
| `docs/development/infrastructure/environments.md` | 環境構成           |
| `docs/development/infrastructure/migration-guide.md` | マイグレーションガイド |
| `docs/development/infrastructure/release-checklist.md` | リリース動作確認チェックリスト |
| `docs/development/pomovue-redesign.md` | Redesign 仕様（コンセプト・強み・設計・課題） |
| `docs/development/pomovue-redesign.html` | Redesign 仕様（HTML ビジュアル版） |
| `docs/development/pomovue-usecase-demo.html` | ユースケースデモ（全画面フロー） |

---

## 環境変数

`.env.example` を参照。
