# 開発ガイドライン

**更新日**: 2026-04-21

---

## 1. ブランチ戦略

### 命名規則

```
phase{nn}/issue-{番号}-{説明}
```

| 要素           | 説明                                               |
| -------------- | -------------------------------------------------- |
| `phase{nn}`    | フェーズ番号（2桁ゼロ埋め: `phase01` `phase02` …） |
| `issue-{番号}` | GitHub Issue 番号                                  |
| `{説明}`       | 内容を表す英単語（ケバブケース）                   |

**例**

```
phase01/issue-66-tasks-table
phase02/issue-77-task-create-modal
phase03/issue-121-landing-page
phase04/issue-122-production-deploy
```

### フェーズ定義

| フェーズ  | 内容                                                         |
| --------- | ------------------------------------------------------------ |
| `phase01` | 基盤構築（認証・共通レイアウト・DB セットアップ）            |
| `phase02` | フルスタック基盤（Supabase Auth・Prisma・API Routes・CI 整備）|
| `phase03` | 機能実装（ゴール・タスク・タイマー・週次レビュー）          |
| `phase04` | 本番デプロイ・インフラ（Vercel・Supabase）                  |
| `phase05` | 発展機能（オンボーディング・ヒートマップ・アニメーション）  |

> フェーズは並行して進めず、`phase01` → `phase02` の順に完了させていく。
> ただし `phase03` 以降は前フェーズの完了を待たず着手可能な場合もある。

### フロー

1. `main` からブランチを切る（`git checkout -b phase01/issue-66-tasks-table`）
2. 実装後に PR を作成（タイトル: `feat: tasks テーブルを作成する (#66)`）
3. レビュー後に `main` へマージ
4. マージ後リモートブランチは自動削除（GitHub Settings で設定済み）

---

## 2. コーディング規約

### フロントエンド（TypeScript / Next.js）

- `noImplicitAny` を有効にし、`any` 型を使用しない
- コンポーネントは関数コンポーネント + Hooks で記述する
- **関数はアロー関数で統一する**（`function` 宣言は使用しない）
  ```ts
  // NG
  export function fetchTasks() { ... }
  // OK
  export const fetchTasks = async () => { ... }
  ```
- ページコンポーネント（`app/`）は薄いラッパーとし、ロジックは `features/{feature}/hooks/` に集約する
- shadcn/ui の UI コンポーネントは `components/ui/` に配置し、直接編集する（ラップしない）

### コードフォーマット（Prettier）

保存時に Prettier で自動整形されるため、生成・記述するコードは `.prettierrc` のルールに従うこと。

| ルール          | 設定値  | 意味                  |
| --------------- | ------- | --------------------- |
| `printWidth`    | `100`   | 1行 100 文字以内      |
| `tabWidth`      | `2`     | インデント 2 スペース |
| `semi`          | `true`  | 文末セミコロンあり    |
| `singleQuote`   | `false` | ダブルクォート使用    |
| `trailingComma` | `"all"` | 末尾カンマあり        |

---

## 3. ディレクトリ・ファイル配置ルール

### 新機能を追加するとき

```
src/features/{feature}/
  api.ts       ← API 呼び出し関数
  types.ts     ← 型定義
  hooks/       ← カスタムフック（useXxx.ts）
  components/  ← UI コンポーネント（XxxForm.tsx など）
```

### 新しいページを追加するとき

1. `src/app/(app)/{page}/page.tsx` にページコンポーネントを作成（薄いラッパー）
2. 認証必須 → `(app)` グループ配下に配置（middleware で保護）
3. 未認証専用 → `(public)` グループ配下に配置

### 新しい API Route を追加するとき

1. `src/app/api/{resource}/route.ts` に Route Handler を作成
2. `docs/development/api-routes.md` のエンドポイント一覧を更新

---

## 4. 開発コマンド

```bash
npm run dev          # 開発サーバー起動（http://localhost:5173）
npm run build        # プロダクションビルド
npm run typecheck    # 型チェック
npm run lint         # ESLint 自動修正 + Prettier 整形
npm run lint:check   # チェックのみ（CI 用）
make help            # Makefile コマンド一覧（DB 操作等）
```

---

## 5. PR・コミット規約

### コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/) に準拠する。

```
{type}: {説明}
```

| type       | 用途                             |
| ---------- | -------------------------------- |
| `feat`     | 新機能・機能追加                 |
| `fix`      | バグ修正                         |
| `refactor` | リファクタリング（挙動変更なし） |
| `docs`     | ドキュメントのみの変更           |
| `test`     | テストの追加・修正               |
| `chore`    | 雑務（依存更新・設定変更など）   |
| `style`    | コードスタイルの変更             |
| `perf`     | パフォーマンス改善               |
| `ci`       | CI 設定の変更                    |
| `build`    | ビルドシステムの変更             |
| `db`       | マイグレーション・スキーマ変更   |

---

### コミット粒度

**1 コミット = 1 つの論理的な変更単位** を原則とする。
「何を変えたか」が 1 行で説明できる粒度が目安。

#### フルスタック（Next.js）：新機能を実装する場合

| #   | コミット内容                                     | type   |
| --- | ------------------------------------------------ | ------ |
| 1   | Prisma スキーマ変更 + マイグレーション           | `db`   |
| 2   | Zod バリデーションスキーマ                       | `feat` |
| 3   | API Route（GET / POST）                          | `feat` |
| 4   | API Route（PATCH / DELETE）                      | `feat` |
| 5   | 型定義 + API 関数（`features/{feature}/api.ts`） | `feat` |
| 6   | カスタムフック（`useXxx.ts`）                    | `feat` |
| 7   | 表示系コンポーネント（一覧・カードなど）         | `feat` |
| 8   | 入力系コンポーネント（フォーム・モーダルなど）   | `feat` |
| 9   | ページコンポーネントへの組み込み                 | `feat` |
| 10  | テスト                                           | `test` |

> コンポーネントが複数ある場合は「一覧系」「フォーム系」のように関心ごとに分けてコミットする。

#### NG 例（まとめすぎ）

```
feat: tasks テーブル・モデル・テスト・API・フロントエンドをすべて実装する
```

→ 何が変わったか把握できず、レビューも困難。

#### OK 例（適切な粒度）

```
db:   tasks テーブルを追加する
feat: Task の Zod バリデーションスキーマを追加する
feat: Tasks API Route（一覧・詳細）を実装する
feat: Tasks API Route（作成・更新・削除）を実装する
feat: Task の型定義と API 関数を追加する
feat: useTask フックを実装する
feat: タスク一覧コンポーネントを実装する
feat: タスク作成フォームを実装する
feat: タスクページに組み込む
test: Tasks API Route のテストを追加する
```

---

### PR サイズのルール

| 指標 | 目安 | 理由 |
|------|------|------|
| 変更ファイル数 | **10 ファイル以下** | 一覧で全体を把握できる |
| 差分行数 | **300 行以下** | 15〜30 分でレビュー可能 |
| コミット数 | **1〜5 コミット** | 流れが追いやすい |

> `package-lock.json` や自動生成ファイルは集計から除外して判断する。

### 1 PR = 1 つの関心事

```
良い例:
  PR 1: feat: Task の Repository 層を実装する
  PR 2: feat: Task の API Route を実装する
  PR 3: feat: タスクページの UI を実装する

悪い例:
  PR 1: feat: Task の API + UI + テスト全部（50 ファイル、1000 行）
```

### 大きな機能の分割パターン

```
機能実装（例: フォーカスページ）:
  PR 1: Prisma スキーマ + Zod バリデーション + API Route（GET）
  PR 2: API Route（POST / PATCH / DELETE）+ テスト
  PR 3: フロントエンド UI（コンポーネント + hooks）
  PR 4: フロントエンド接続（api.ts + 画面統合）
```

---

### PR

- タイトルはコミットメッセージと同形式（例: `feat: tasks テーブルを作成する (#66)`）
- 機能変更を伴う PR には関連ドキュメントの更新を含める
- 1 PR = 1 Issue を原則とし、複数 Issue をまたぐ変更は PR を分割する
- **PR 本文に必ず `Closes #Issue番号` を記載する**（マージ時に Issue が自動クローズされる）

#### PR 本文テンプレート

```markdown
## Summary
- {変更点1}
- {変更点2}

## Test plan
- [ ] {確認項目1}
- [ ] {確認項目2}

## 動作確認
- [ ] ローカルで動作確認済み
- [ ] lint が通ることを確認済み（`npm run lint:check`）
- [ ] 型チェックが通ることを確認済み（`npm run typecheck`）

Closes #{Issue番号}
```

#### `Closes` キーワード一覧

| キーワード     | 動作                                |
| -------------- | ----------------------------------- |
| `Closes #66`   | マージ時に Issue #66 を自動クローズ |
| `Fixes #66`    | 同上（バグ修正 Issue に使う）       |
| `Resolves #66` | 同上                                |
