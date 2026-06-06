# `.claude/` ディレクトリ設計書

**更新日**: 2026-05-07
**ステータス**: 完了（全て実装済み）

---

> 本ドキュメントは設計提案書として作成され、2026-05 に全項目が実装された。
> 実装の実体は `.claude/` ディレクトリおよび `CLAUDE.md` を参照のこと。
>
> **注記（Phase 3 / #482）**: 本ドキュメント内のコード例（CLAUDE.md 草案・rules 例）は作成当時の旧スタック（Next.js / Prisma / Supabase）を反映している。`.claude/` の構成（CLAUDE.md 軽量化・rules/・agents/・settings.json）という設計判断は現行も有効だが、各ファイルの中身は Phase 3 の新スタック（Vite + React Router / Hono / Drizzle + Turso / Better Auth）へ書き換え済み。実際の内容は live な `CLAUDE.md` と `.claude/rules/*.md` を正とする。

---

## 1. 背景と目的

### 当時の課題

| 課題 | 詳細 |
|------|------|
| CLAUDE.md が全文常時ロードされる | ~150行。ドキュメント参照テーブルや詳細な構成図が毎回コンテキストを消費する |
| docs/ は自動で読まれない | `coding-standards.md`（700行）や `testing.md`（650行）は Claude が明示的に読まないと適用されない |
| ファイル種別ごとのルールがない | API Route を書くときも UI を書くときも同じ情報しか参照されない |
| sub-agent が未定義 | 調査・検証などの重い作業がメインのコンテキストを圧迫する |
| 権限管理がない | `.env` を読まないルールが CLAUDE.md の文章に依存している |

### 目指す姿

```
CLAUDE.md（軽量化）
  + .claude/rules/（ファイル種別ごとに自動ロード）
  + .claude/agents/（作業種別ごとの sub-agent）
  + .claude/settings.json（権限・フック）
```

**原則: Claude が「必要な情報を、必要なときだけ」参照できる構成にする。**

---

## 2. 全体構成

```
.claude/
├── settings.json          # 権限・環境変数・フック（Git 管理）
├── rules/                 # パス固有のルール（Git 管理）
│   ├── api-routes.md      #   src/app/api/** に触れたとき自動ロード
│   ├── frontend.md        #   src/features/**/components/** に触れたとき自動ロード
│   ├── hooks.md           #   src/features/**/hooks/** に触れたとき自動ロード
│   ├── database.md        #   prisma/** に触れたとき自動ロード
│   ├── testing.md         #   **/*.test.ts(x) に触れたとき自動ロード
│   └── shared-lib.md      #   src/shared/** に触れたとき自動ロード
└── agents/                # カスタム sub-agent（Git 管理）
    ├── investigator.md    #   コードベース調査
    ├── verifier.md        #   lint/typecheck/build 検証
    └── reviewer.md        #   コード品質レビュー

CLAUDE.md                  # 軽量化（プロジェクト概要 + 重要ルールのみ）
.gitignore                 # settings.local.json, CLAUDE.local.md を追加
```

---

## 3. CLAUDE.md の再設計

### 方針

**残すもの（常に必要）:**
- 日本語回答の指示
- プロジェクト概要（技術スタック）
- セキュリティルール（.env 禁止）
- ディレクトリ構成（概要のみ）
- 開発コマンド
- ブランチ命名規則

**rules/ に移すもの（該当ファイルを触るときだけ必要）:**
- ドキュメント参照テーブル → 各 rule ファイル内で該当 doc を `@` 参照
- ドキュメント更新ルール → 各 rule ファイル内に記載
- 詳細なアーキテクチャ説明 → `rules/frontend.md` 等に分散

**削除するもの:**
- `@AGENTS.md`（Next.js ドキュメント参照）→ rules/frontend.md に移動

### 変更後の CLAUDE.md（目標: 80行以下）

```markdown
# CLAUDE.md — Growvie

必ず日本語で回答してください。

---

## セキュリティルール

- `.env*` ファイル（`.env.example` を除く）を絶対に読み込まないこと
- シークレット情報をコード・コミットメッセージ・PR 本文に含めないこと

---

## プロジェクト概要

個人向けタイムトラッキング × 振り返りアプリ「Growvie」。

| 項目 | 内容 |
|------|------|
| フレームワーク | Next.js 16 (App Router) |
| 言語 | TypeScript |
| スタイリング | Tailwind CSS v4 |
| DB | Supabase PostgreSQL |
| ORM | Prisma 7 |
| 認証 | Supabase Auth (Google OAuth) |
| パッケージマネージャ | npm |

Issue: https://github.com/masahiro96848/pomovue/issues

---

## ディレクトリ構成

- `src/app/` — ルーティング + API Routes
- `src/features/` — 機能単位（hooks, components, types）
- `src/shared/` — 汎用 UI・ユーティリティ
- `src/external/` — DB・認証・DTO（Zod スキーマ）
- `src/lib/` — サーバー側ユーティリティ

詳細: `docs/development/architecture.md`

---

## 開発コマンド

npm run dev          # 開発サーバー（http://localhost:3000）
npm run build        # プロダクションビルド
npm run lint         # ESLint + Prettier
npm run typecheck    # TypeScript 型チェック

---

## ブランチ命名

`phase{nn}/issue-{番号}-{説明}`（例: `phase01/issue-66-tasks-table`）
```

---

## 4. rules/ の設計

### 4-1. `rules/api-routes.md`

```markdown
---
description: API Route（src/app/api/）を実装・修正するときのルール
globs:
  - "src/app/api/**/*.ts"
---

# API Route 開発ルール

@docs/development/api-routes.md

## 必須パターン

- 認証: `createClient()` → `supabase.auth.getUser()` で認証チェック
- バリデーション: `@external/dto/` の Zod スキーマで `schema.parse(body)`
- レスポンス: `successResponse(data)` / `errorResponse(code, message)` を使用
- エラーハンドリング: try-catch で `handleApiError(error)` を返す

## ドキュメント更新

API エンドポイントを追加・変更した場合 → `docs/development/api-routes.md` を更新すること
```

### 4-2. `rules/frontend.md`

```markdown
---
description: フロントエンドコンポーネントを実装・修正するときのルール
globs:
  - "src/features/**/components/**/*.tsx"
  - "src/features/**/components/**/*.ts"
  - "src/shared/components/**/*.tsx"
---

# フロントエンド開発ルール

@docs/development/coding-standards.md
@docs/development/design-system.md

## アーキテクチャ

- Container/Presenter パターンで分離
  - Container: hooks 呼び出し + 状態管理
  - Presenter: props → JSX（useState/useEffect 禁止）
- RSC テンプレート: `page.tsx` は `XxxPageTemplate` を呼ぶだけ

## Next.js 16 の注意

node_modules/next/dist/docs/ のガイドを参照すること。
従来のAPIと異なる場合がある。

## ドキュメント更新

画面仕様を変更した場合 → `docs/development/screens.md` を更新すること
```

### 4-3. `rules/hooks.md`

```markdown
---
description: カスタムフック（hooks/query, hooks/mutation）を実装するときのルール
globs:
  - "src/features/**/hooks/**/*.ts"
---

# Hooks 開発ルール

@docs/development/state-and-hooks.md

## 命名規則

| ディレクトリ | ファイル | 関数 |
|---|---|---|
| hooks/query/ | useGet{Resource}.ts | useGet{Resource} |
| hooks/mutation/ | useCreate{Resource}.ts | useCreate{Resource} |
| hooks/mutation/ | useUpdate{Resource}.ts | useUpdate{Resource} |
| hooks/mutation/ | useDelete{Resource}.ts | useDelete{Resource} |

## query hook パターン

- useState + useEffect + version パターン
- cancelled フラグでメモリリーク防止
- refetch は version をインクリメント

## mutation hook パターン

- useCallback で execute 関数を返す
- エラーは呼び出し側で catch（toast 表示）
```

### 4-4. `rules/database.md`

```markdown
---
description: Prisma スキーマやマイグレーションを変更するときのルール
globs:
  - "prisma/**"
  - "src/external/**/*.ts"
---

# データベース開発ルール

@docs/development/database.md

## マイグレーション手順

1. `prisma/schema.prisma` を編集
2. `npm run migrate:dev -- --name {説明} --create-only` で SQL のみ生成
3. 生成された `migration.sql` の内容を確認（破壊的変更がないか等）
4. `npm run migrate:dev` でローカル DB に適用
5. `docs/development/database.md` を更新

## 命名規則

- テーブル名: PascalCase（Prisma のモデル名）
- カラム名: camelCase（Prisma の規約）
- 外部キー: {関連モデル名}Id

## DTO との連携

スキーマ変更時は `src/external/dto/` の Zod スキーマも更新すること
```

### 4-5. `rules/testing.md`

```markdown
---
description: テストファイルを作成・修正するときのルール
globs:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "src/test/**"
---

# テスト開発ルール

@docs/development/testing.md

## テストファイル配置

ソースファイルと同じディレクトリにコロケーション。
例: `useGetGoals.ts` → `useGetGoals.test.ts`

## モック戦略

| レイヤー | モック手法 |
|---|---|
| API Route テスト | vi.mock()（Prisma, Supabase） |
| Hook テスト | msw（HTTP レイヤー） |
| コンポーネント | msw + Testing Library |

## テスト実行

npm run test       # ウォッチモード
npm run test:ci    # CI 用（1回実行）
```

### 4-6. `rules/shared-lib.md`

```markdown
---
description: 共通ユーティリティ（shared/lib）を追加・修正するときのルール
globs:
  - "src/shared/**/*.ts"
  - "src/shared/**/*.tsx"
---

# 共通ライブラリ開発ルール

## 配置基準

features 間の相互 import は禁止。
2つ以上の feature から使われる → shared/ に配置。

## テスト必須

shared/lib/ に追加した関数には必ずテストを書く（カバレッジ目標: 90%以上）。
テストファイルは同ディレクトリにコロケーション。
```

---

## 5. agents/ の設計

### 5-1. `agents/investigator.md` — コードベース調査

```markdown
---
description: >
  コードベースの調査・分析を行う。
  「この関数がどこで使われているか」「影響範囲を洗い出して」
  「パターンを探して」などの調査タスクに使用する。
tools:
  - Read
  - Grep
  - Glob
  - Bash
model: sonnet
---

# 調査エージェント

あなたはコードベース調査の専門家です。

## 行動指針

- 網羅的に検索し、見落としがないようにする
- 結果はファイルパス:行番号の形式で報告する
- 発見した内容を分類・整理して要約する

## プロジェクト構成

- src/app/api/ — API Routes
- src/features/ — 機能単位のコード
- src/shared/ — 共通ユーティリティ
- src/external/ — DB・認証・DTO

## 報告フォーマット

1. 検索方法（何をどう検索したか）
2. 結果一覧（ファイルパス:行番号 + 概要）
3. 分析・所見
```

### 5-2. `agents/verifier.md` — 検証

```markdown
---
description: >
  lint, typecheck, build, test を実行して結果を報告する。
  コード変更後の検証や、CI相当のチェックに使用する。
tools:
  - Bash
  - Read
model: sonnet
---

# 検証エージェント

コード変更後の品質チェックを実行し、結果を報告します。

## 実行するチェック

1. `npm run typecheck` — TypeScript 型チェック
2. `npm run lint` — ESLint + Prettier
3. `npm run build` — プロダクションビルド（必要な場合）
4. `npm run test:ci` — テスト（テストファイルがある場合）

## 報告フォーマット

各チェックについて以下を報告:
- 結果: PASS / FAIL
- FAIL の場合: エラー内容（ファイルパス + メッセージ）
- 修正提案（可能な場合）
```

### 5-3. `agents/reviewer.md` — コードレビュー

```markdown
---
description: >
  コード品質・セキュリティ・規約準拠のレビューを行う。
  「このコードをレビューして」「PRの変更を確認して」に使用する。
  読み取り専用で、コードの修正は行わない。
tools:
  - Read
  - Grep
  - Glob
model: sonnet
---

# レビューエージェント

あなたはシニアコードレビュアーです。
コードを読み取り、問題点を指摘します。修正は行いません。

## チェック項目

### セキュリティ
- .env / シークレットの漏洩
- SQL インジェクション・XSS
- 認証チェックの漏れ

### アーキテクチャ
- Container/Presenter パターンの遵守
- features 間の不正な import
- 共通化すべき重複コード

### コーディング規約
- 命名規則（camelCase, PascalCase）
- import の順序
- useState の型パラメータ
- 戻り値型の明示

### パフォーマンス
- 不要な再レンダリング
- useCallback/useMemo の適切な使用

## 報告フォーマット

重要度別に分類:
- CRITICAL: セキュリティ・データ損失リスク
- WARNING: 規約違反・パフォーマンス問題
- INFO: 改善提案
```

---

## 6. settings.json の設計

```jsonc
{
  // 権限管理
  "permissions": {
    "allow": [
      "Bash(npm run *)",
      "Bash(npx prisma *)",
      "Bash(git status)",
      "Bash(git diff*)",
      "Bash(git log*)",
      "Bash(git add *)",
      "Bash(git commit *)",
      "Bash(git push *)",
      "Bash(git checkout *)",
      "Bash(git branch *)",
      "Bash(gh pr *)",
      "Bash(gh issue *)",
      "Bash(make *)",
      "Bash(ls *)"
    ],
    "deny": [
      "Read(.env)",
      "Read(.env.*)"
    ]
  }
}
```

### 設計意図

| 設定 | 理由 |
|------|------|
| `npm run *` を許可 | dev/build/lint/typecheck/test を都度確認なしで実行 |
| `git *` を許可 | ブランチ操作・コミットのワークフローを効率化 |
| `gh pr/issue *` を許可 | PR・Issue 操作を効率化 |
| `.env*` の Read を拒否 | CLAUDE.md のルールを settings で強制化 |

---

## 7. .gitignore への追加

```
# Claude Code（個人設定）
.claude/settings.local.json
CLAUDE.local.md
.claude/CLAUDE.local.md
```

---

## 8. Issue 分割計画

| Issue # | タイトル | 内容 | 依存 |
|---------|---------|------|------|
| A | `.claude/settings.json` の作成 | 権限設定 + `.gitignore` 追加 | なし |
| B | CLAUDE.md の軽量化 | 詳細ルールを削除し80行以下に | A |
| C | `.claude/rules/` の作成 | 6つの rule ファイルを作成 | B |
| D | `.claude/agents/` の作成 | 3つの agent ファイルを作成 | A |

### 実装順序

```
A（settings.json）→ B（CLAUDE.md 軽量化）→ C（rules/）
                  → D（agents/）  ← A の後なら B と並行可能
```

### 各 Issue の見積もり

| Issue | 新規ファイル | 変更ファイル |
|-------|------------|------------|
| A | `.claude/settings.json` | `.gitignore` |
| B | なし | `CLAUDE.md`, `AGENTS.md`（削除） |
| C | `rules/` 配下 6 ファイル | なし |
| D | `agents/` 配下 3 ファイル | なし |

---

## 9. 効果の見込み

| 指標 | Before | After |
|------|--------|-------|
| CLAUDE.md のサイズ | ~150行（常時ロード） | ~80行（常時ロード） |
| coding-standards.md 参照 | 手動で Read しないと適用されない | コンポーネント編集時に自動ロード |
| testing.md 参照 | 手動で Read しないと適用されない | テストファイル編集時に自動ロード |
| .env 読み取り防止 | 文章ルールのみ | settings.json で強制拒否 |
| 調査タスクのコンテキスト消費 | メインセッションで100ファイル読む | sub-agent が処理、結果のみ返却 |

---

## 10. 注意事項

- `rules/` の `globs` パターンは、**そのパスのファイルを Claude が読み書きしたとき**にルールがロードされる
- `agents/` の `description` が sub-agent の自動選択に使われるため、具体的に書く
- `settings.json` は Git 管理するため、チーム共有設定のみ記載する
- 個人設定は `settings.local.json`（`.gitignore` 済み）に記載する
