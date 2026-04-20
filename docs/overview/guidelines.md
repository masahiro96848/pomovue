# 開発ガイドライン

**更新日**: 2026-03-14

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

| フェーズ  | 内容                                                                              |
| --------- | --------------------------------------------------------------------------------- |
| `phase01` | バックエンド API 基盤（DB テーブル・CRUD API・認証関連 API）                      |
| `phase02` | フロントエンド API 接続（モーダル実装・モックデータ置き換え・空/ローディング UI） |
| `phase03` | 機能拡充（統計 API・ダッシュボード API・ランディングページ）                      |
| `phase04` | 本番デプロイ・インフラ（Vercel + Cloud Run + Neon・Sentry）                       |
| `phase05` | 発展機能（オンボーディング・ヒートマップ・振り返り・アニメーション）              |

> フェーズは並行して進めず、`phase01` → `phase02` の順に完了させていく。
> ただし `phase03` 以降は前フェーズの完了を待たず着手可能な場合もある。

### フロー

1. `main` からブランチを切る（`git checkout -b phase01/issue-66-tasks-table`）
2. 実装後に PR を作成（タイトル: `feat: tasks テーブルを作成する (#66)`）
3. レビュー後に `main` へマージ
4. マージ後リモートブランチは自動削除（GitHub Settings で設定済み）

---

## 2. コーディング規約

### バックエンド（Ruby / Rails）

- `rubocop-rails-omakase` をベースとした RuboCop ルールに従う
- コントローラは薄く保ち、ビジネスロジックは Service / Concern に切り出す
- API は `api/v1/` 以下にバージョニングして配置する
- `before_action :authenticate_user!` を ApplicationController でデフォルト適用し、認証不要のアクションだけ `skip_before_action` する

### フロントエンド（TypeScript / React）

- `noImplicitAny` を有効にし、`any` 型を使用しない
- コンポーネントは関数コンポーネント + Hooks で記述する
- **関数はアロー関数で統一する**（`function` 宣言は使用しない）
  ```ts
  // NG
  export function fetchTasks() { ... }
  // OK
  export const fetchTasks = async () => { ... }
  ```
- ページコンポーネント（`routes/`）は薄いラッパーとし、ロジックは `features/{feature}/hooks/` に集約する
- shadcn/ui の UI コンポーネントは `components/ui/` に配置し、直接編集する（ラップしない）
- API パスは `constants/apiRoutes.ts` の `API_ROUTES` で一元管理し、直書きしない

### コードフォーマット（Prettier）

保存時に Prettier で自動整形されるため、生成・記述するコードは `.prettierrc` のルールに従うこと。

| ルール          | 設定値  | 意味                  |
| --------------- | ------- | --------------------- |
| `printWidth`    | `100`   | 1行 100 文字以内      |
| `tabWidth`      | `2`     | インデント 2 スペース |
| `semi`          | `true`  | 文末セミコロンあり    |
| `singleQuote`   | `false` | ダブルクォート使用    |
| `trailingComma` | `"all"` | 末尾カンマあり        |

**揃え用スペースは入れない**（Prettier が整形するため差分が生じる）

```ts
// NG：揃えるために余分なスペースを入れる
const [title, setTitle] = useState('')
const [priority, setPriority] = useState<string | null>(null)

const config = {
  high: { label: '高' },
  medium: { label: '中' },
}

// OK：Prettier の出力に合わせる
const [title, setTitle] = useState('')
const [priority, setPriority] = useState<string | null>(null)

const config = {
  high: { label: '高' },
  medium: { label: '中' },
}
```

---

## 3. ディレクトリ・ファイル配置ルール

### 新機能を追加するとき

```
frontend/app/features/{feature}/
  api.ts       ← API 呼び出し関数（API_ROUTES を使用）
  types.ts     ← 型定義
  hooks/       ← カスタムフック（useXxx.ts）
  components/  ← UI コンポーネント（XxxForm.tsx など）
```

### 新しいページを追加するとき

1. `frontend/app/routes/{page}.tsx` にページコンポーネントを作成（薄いラッパー）
2. `frontend/app/routes.ts` にルートを登録
   - 認証必須 → `RequireAuth` レイアウト下に配置
   - 未認証専用 → `GuestOnly` レイアウト下に配置

### 新しい API エンドポイントを追加するとき

1. `api-server/app/controllers/api/v1/` にコントローラを作成
2. `api-server/config/routes.rb` にルートを追加
3. `frontend/app/constants/apiRoutes.ts` の `API_ROUTES` にパス定数を追加
4. `frontend/app/api/{domain}/` に API 関数を追加
5. `docs/features/{feature}-management.md` の API 仕様を更新

---

## 4. 開発コマンド

```bash
# Docker 起動（前提）
docker compose up -d

# バックエンド
docker compose exec backend bundle exec rspec         # テスト全体
docker compose exec backend bundle exec rspec spec/models/user_spec.rb  # 単一ファイル
docker compose exec backend bundle exec rubocop       # Lint
docker compose exec backend bundle exec rubocop -A    # 自動修正
docker compose exec backend rails db:migrate          # マイグレーション

# フロントエンド
docker compose exec frontend npm run typecheck        # 型チェック
docker compose exec frontend npm run lint             # ESLint 自動修正 + Prettier 整形（両方まとめて実行）
docker compose exec frontend npm run lint:check       # チェックのみ（修正なし・CI 用）
```

---

## 5. 仕様駆動開発フロー

1. **仕様を書く** — 実装前に `docs/features/{feature}-management.md` を作成する
2. **レビュー** — 仕様を確認し、実装方針を確定する
3. **実装** — 仕様に従ってコードを書く
4. **ドキュメントを更新** — 仕様変更が生じた場合はドキュメントも更新する

---

## 6. PR・コミット規約

### コミットメッセージ

```
{type}: {説明}
```

| type       | 用途                             |
| ---------- | -------------------------------- |
| `feat`     | 新機能・機能追加                 |
| `fix`      | バグ修正                         |
| `refactor` | リファクタリング（挙動変更なし） |
| `docs`     | ドキュメントのみの変更           |
| `test`     | テスト・Factory の追加・修正     |
| `db`       | マイグレーション・スキーマ変更   |
| `chore`    | 雑務（依存更新・設定変更など）   |

---

### コミット粒度

**1コミット = 1つの論理的な変更単位** を原則とする。
「何を変えたか」が1行で説明できる粒度が目安。

---

#### バックエンド：新テーブルを追加する場合

| #   | コミット内容                                          | type   |
| --- | ----------------------------------------------------- | ------ |
| 1   | マイグレーションファイル + schema.rb の更新           | `db`   |
| 2   | モデルファイル（バリデーション・スコープ）            | `feat` |
| 3   | 既存モデルへのアソシエーション追加（`has_many` など） | `feat` |
| 4   | Factory の追加                                        | `test` |
| 5   | モデルのユニットテスト                                | `test` |

#### バックエンド：CRUD API を実装する場合

| #   | コミット内容                                       | type   |
| --- | -------------------------------------------------- | ------ |
| 1   | ルーティング（`routes.rb`）の追加                  | `feat` |
| 2   | コントローラ（index / show）                       | `feat` |
| 3   | コントローラ（create / update / destroy）          | `feat` |
| 4   | リクエストスペック（正常系）                       | `test` |
| 5   | リクエストスペック（異常系・バリデーションエラー） | `test` |

> アクションが少ない場合は index+show / create+update+destroy をまとめても可。
> ただし「一覧・詳細」と「作成・更新・削除」は関心が異なるため分けることを推奨。

#### フロントエンド：新機能を実装する場合

| #   | コミット内容                                     | type   |
| --- | ------------------------------------------------ | ------ |
| 1   | 型定義（`types.ts`）                             | `feat` |
| 2   | API 関数（`api.ts`）と `API_ROUTES` への定数追加 | `feat` |
| 3   | カスタムフック（`useXxx.ts`）                    | `feat` |
| 4   | 表示系コンポーネント（一覧・カードなど）         | `feat` |
| 5   | 入力系コンポーネント（フォーム・モーダルなど）   | `feat` |
| 6   | ページコンポーネントへの組み込み                 | `feat` |

> コンポーネントが複数ある場合は「一覧系」「フォーム系」のように関心ごとに分けてコミットする。

---

#### NG 例（まとめすぎ）

```
feat: tasks テーブル・モデル・テスト・API・フロントエンドをすべて実装する
```

→ 何が変わったか把握できず、レビューも困難。

#### OK 例（適切な粒度）

```
db:   tasks テーブルを追加する
feat: Task モデルを追加する（バリデーション・スコープ）
feat: User モデルに has_many :tasks を追加する
test: Task モデルの Factory を追加する
test: Task モデルのユニットテストを追加する
feat: tasks ルーティングを追加する
feat: TasksController の一覧・詳細アクションを実装する
feat: TasksController の作成・更新・削除アクションを実装する
test: TasksController のリクエストスペックを追加する（正常系）
test: TasksController のリクエストスペックを追加する（異常系）
```

---

### PR

- タイトルはコミットメッセージと同形式（例: `feat: tasks テーブルを作成する (#66)`）
- 機能変更を伴う PR には `docs/features/` の仕様書 or 更新を含める
- 1 PR = 1 Issue を原則とし、複数 Issue をまたぐ変更は PR を分割する
- **PR 本文に必ず `Closes #Issue番号` を記載する**（マージ時に Issue が自動クローズされる）

#### PR 本文テンプレート

```markdown
## 概要

{Issue の概要を1〜2行で説明}

## 課題

Closes #{Issue番号}

## 対応内容

- {変更点1}
- {変更点2}

## 期待される動作

- [ ] {確認項目1}
- [ ] {確認項目2}

## スクリーンショット

<!-- UI の変更がある場合は画像を貼ってください。変更がない場合は削除してください。-->

## 動作確認

- [ ] ローカルで動作確認済み
- [ ] lint が通ることを確認済み（`npm run lint`）
- [ ] 型チェックが通ることを確認済み（`npm run typecheck`）

## 補足事項

<!-- 実装の判断背景・懸念点・今後の課題などがあれば記載してください。なければ削除してください。-->
```

#### `Closes` キーワード一覧

| キーワード     | 動作                                |
| -------------- | ----------------------------------- |
| `Closes #66`   | マージ時に Issue #66 を自動クローズ |
| `Fixes #66`    | 同上（バグ修正 Issue に使う）       |
| `Resolves #66` | 同上                                |
