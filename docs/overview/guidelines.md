# 開発ガイドライン

**更新日**: 2026-06-01

---

## 1. ブランチ戦略

### ブランチ構成

```
main ← feature/bug ブランチ → PR → main（= production）
```

| ブランチ | 用途 | Cloudflare 環境 | 保護 |
|---------|------|----------------|------|
| `feature/*` | 機能開発・バグ修正 | Workers Preview（`[env.preview]`） | main から切る |
| `hotfix/*` | 緊急修正 | Workers Preview（`[env.preview]`） | main から切る |
| `main` | 本番 | Workers Production（`[env.production]`） | force push 禁止 |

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
hotfix/issue-210-login-error
```

> フェーズ番号は連番で継続する。リリース前の `phase01`〜`phase02` の区分は開発初期の計画用であり、リリース後は番号のみ使用する。

---

## 2. リリースフロー

### 通常リリース（機能追加・改善）

```
1. Issue 作成
2. main から feature ブランチを切る
   $ git checkout main && git pull
   $ git checkout -b phase{nn}/issue-{番号}-{説明}
3. 実装・コミット
4. main 向けに PR 作成（Closes #Issue番号）
5. typecheck / lint / test が pass することを確認
6. Cloudflare Workers preview URL で動作確認
7. main にマージ → 本番デプロイ
8. 本番で動作確認
```

### DB マイグレーションを含むリリース

```
1. src/external/db/drizzle.ts を編集 → npm run db:generate -- --name {説明} で migration SQL を生成
2. npm run db:migrate でローカル DB に適用・動作確認
3. PR 作成 → GitHub Actions が preview Turso DB に db:migrate:dev を適用
4. preview URL で動作確認
5. main にマージ → GitHub Actions が本番 Turso DB に db:migrate:prod を適用
6. 本番で動作確認
```

> 詳細は [infrastructure/migration-guide.md](../development/infrastructure/migration-guide.md) を参照。

### 緊急修正（hotfix）

```
1. main から直接 hotfix ブランチを切る
   $ git checkout main && git pull
   $ git checkout -b hotfix/issue-{番号}-{説明}
2. 修正・PR 作成（main 向け）
3. 最短でマージ → 本番デプロイ
```

---

## 4. DB マイグレーション自動化

GitHub Actions で PR / main へのマージ時にマイグレーションを自動適用する。

| トリガー | 対象 DB | 条件・処理 |
|---------|--------|-----------|
| PR / preview デプロイ | preview Turso DB | `drizzle/**` に変更あり → `db:migrate:dev` |
| main に push | 本番 Turso DB | `drizzle/**` に変更あり → `db:migrate:prod` |

マイグレーションファイル（`drizzle/`）に変更がなければマイグレーション適用はスキップされる。本番では `db:push` を使わない（migration history がずれる）。

---

## 5. コーディング規約

### フロントエンド（TypeScript / Vite + React Router v7）

- `noImplicitAny` を有効にし、`any` 型を使用しない
- コンポーネントは関数コンポーネント + Hooks で記述する
- **関数・hook・Hono ルートはアロー関数 + `export const` で統一する**（`function` 宣言は使用しない）
  ```ts
  // NG
  export function fetchTasks() { ... }
  // OK
  export const fetchTasks = async () => { ... }
  ```
- ルート要素（`src/pages/**`）は薄い shell とし、画面ロジックは `src/components/pages/{domain}/{list,detail}/` の index / template / presenter に分離する
- shadcn/ui の UI コンポーネントは `src/shared/components/ui/` に配置し、直接編集する（ラップしない）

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

## 6. ディレクトリ・ファイル配置ルール

### 新機能（画面）を追加するとき

画面（domain）× 操作（list/create/update/delete）の単位で凝集する。

```
src/components/pages/{domain}/{list|detail}/
  index.tsx                 ← Container（hooks 呼び出し + 状態管理）
  template.tsx              ← Layout（presenter + modal 配置・React.memo）
  components/{op}/           ← 操作ごと（list/create/update/delete）
    presenter.tsx           ←   UI 組み立て（ui/ を集約）
    ui/                     ←   表示部品
    hooks/                  ←   useGetXxx / useXxx（TanStack Query）
    api/                    ←   openapi-fetch ラッパー（純粋関数）
  ../shared/                ← list/detail 共有（queryKeys.ts 等）
```

### 新しいページを追加するとき

1. `src/pages/(authenticated)/{domain}/index.tsx` に page shell を作成（`components/pages` の `index.tsx` を呼ぶだけ）
2. 認証必須 → `(authenticated)` グループ配下に配置
3. 未認証専用 → `(guest)` / `(public)` グループ配下に配置

### 新しい API エンドポイントを追加するとき

1. **先に** `api-spec/openapi.yaml` にエンドポイントを定義する（Source of Truth・Spec-first）
2. `src/server/routes/{resource}.ts` に Hono ハンドラを実装（集計・トランザクションは `src/server/_logic/{domain}/` に抽出）
3. `docs/development/api-routes.md` のエンドポイント一覧を更新

---

## 7. 開発コマンド

```bash
npm run dev          # Web 開発サーバー起動（Vite）
npx wrangler dev     # API（Hono Worker）のローカル実行
npm run build        # プロダクションビルド
npm run typecheck    # 型チェック
npm run lint         # Prettier 整形（server/external、自動修正あり）
npm run lint:check   # Prettier チェックのみ（CI 用）
npm run test:ci      # テスト実行（CI 用）
npm run db:generate  # migration SQL 生成（drizzle/）
npm run db:migrate   # ローカル DB にマイグレーション適用
```

---

## 8. PR・コミット規約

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

#### 新機能を実装する場合

| #   | コミット内容                                          | type   |
| --- | ---------------------------------------------------- | ------ |
| 1   | Drizzle スキーマ変更 + migration（`drizzle/`）        | `db`   |
| 2   | OpenAPI 仕様（`api-spec/openapi.yaml`）にエンドポイント定義 | `feat` |
| 3   | Hono ルート（GET / POST）+ `_logic`                  | `feat` |
| 4   | Hono ルート（PATCH / DELETE）+ `_logic`              | `feat` |
| 5   | API ラッパー（`components/pages/{domain}/.../api/`）   | `feat` |
| 6   | カスタムフック（`useGetXxx` / `useXxx`）              | `feat` |
| 7   | 表示系（`presenter` / `ui`）                          | `feat` |
| 8   | 入力系（create / update / delete の presenter・ui）   | `feat` |
| 9   | `index` / `template` への組み込み + page shell        | `feat` |
| 10  | テスト                                               | `test` |

> コンポーネントが複数ある場合は「一覧系」「フォーム系」のように関心ごとに分けてコミットする。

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
  PR 1: feat: Task の _logic 層を実装する
  PR 2: feat: Task の Hono ルートを実装する
  PR 3: feat: タスクページの UI を実装する

悪い例:
  PR 1: feat: Task の API + UI + テスト全部（50 ファイル、1000 行）
```

### 大きな機能の分割パターン

```
機能実装（例: フォーカスページ）:
  PR 1: Drizzle スキーマ + OpenAPI 仕様 + Hono ルート（GET）
  PR 2: Hono ルート（POST / PATCH / DELETE）+ _logic + テスト
  PR 3: フロントエンド UI（presenter / ui + hooks）
  PR 4: フロントエンド接続（api/ + index / template 統合）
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
