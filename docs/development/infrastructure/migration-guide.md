# マイグレーションガイド

**更新日**: 2026-04-30

---

## コマンド一覧

| コマンド | 環境 | 用途 |
|----------|------|------|
| `npm run migrate:dev` | local | マイグレーション生成 + ローカル DB に適用 |
| `npm run migrate:deploy:prod` | prod | 本番 DB にマイグレーション適用（生成しない） |
| `npm run migrate:status:prod` | prod | 本番 DB の適用状況を確認 |

### `migrate dev` と `migrate deploy` の違い

| | `migrate dev` | `migrate deploy` |
|---|---|---|
| SQL 生成 | する | しない |
| DB 適用 | する | する |
| Prisma Client 再生成 | する | しない |
| データリセットの可能性 | あり | なし |
| 用途 | **開発のみ** | **本番のみ** |

---

## マイグレーション実行前の確認事項

マイグレーションを実行する前に、以下を必ず確認すること。

| # | 確認項目 | 確認方法 |
|---|----------|----------|
| 1 | ローカル DB が起動しているか | `supabase status` で URL が返ること |
| 2 | 生成された SQL の内容が意図通りか | `migration.sql` を目視確認 |
| 3 | 破壊的変更（カラム削除・型変更）がないか | SQL に `DROP` / `ALTER COLUMN ... TYPE` がないこと |
| 4 | 本番適用前にステータスを確認したか | `npm run migrate:status:prod` |
| 5 | 本番適用は `migrate:deploy:prod` を使っているか | `migrate:dev` を本番で使わないこと（データリセットの可能性あり） |

> **重要**: `--create-only` オプションで SQL ファイルだけ生成し、中身を確認してから適用する運用を推奨。
>
> ```bash
> npm run migrate:dev -- --name {説明} --create-only
> # → migration.sql を確認・編集
> npm run migrate:dev
> # → ローカル DB に適用
> ```

---

## 日常の開発フロー

### 1. テーブル作成・カラム追加

```bash
# 1. schema.prisma を編集
# 例: Task モデルに memo カラムを追加
#   memo String? @db.Text

# 2. マイグレーション生成（SQL のみ、適用しない）
npm run migrate:dev -- --name add_memo_to_tasks --create-only

# 3. 生成された migration.sql を確認
# → prisma/migrations/20260430XXXXXX_add_memo_to_tasks/migration.sql

# 4. 問題なければローカル DB に適用
npm run migrate:dev
```

### 2. コミット + PR

```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "db: tasks テーブルに memo カラムを追加"
```

### 3. 本番適用

PR マージ後（または事前に）本番 DB にマイグレーションを適用する。

```bash
# 状況確認（必ず実行）
npm run migrate:status:prod

# 適用
npm run migrate:deploy:prod
```

---

## ロールバック

Prisma には公式のロールバックコマンドがない。状況に応じて対処する。

### まだマージしていない場合（ローカルのみ）

```bash
# マイグレーションをリセットして再適用（⚠ ローカルデータ全削除）
npm run migrate:reset
```

または、生成されたマイグレーションディレクトリを削除して `schema.prisma` を元に戻す。

```bash
# 直前のマイグレーションを取り消す
rm -rf prisma/migrations/20260430XXXXXX_add_memo_to_tasks/
git checkout prisma/schema.prisma
npm run migrate:dev
```

### 本番適用済みの場合

**逆マイグレーション（手動）** で対処する。元に戻す SQL を新しいマイグレーションとして作成する。

```bash
# 1. schema.prisma を修正（カラム削除など）

# 2. 新しいマイグレーションを生成
npm run migrate:dev -- --name revert_memo_from_tasks

# 3. 本番に適用
npm run migrate:deploy:prod
```

> **重要**: 本番 DB で `migrate reset` は絶対に実行しない。データが全て消える。

---

## 破壊的変更の手順

カラム削除・型変更などデータロスのリスクがある変更は、段階的に行う。

### 例: カラム名変更（`memo` → `note`）

#### Step 1: 新カラム追加 + データコピー

```bash
# schema.prisma に note カラムを追加（memo は残す）
npm run migrate:dev -- --name add_note_to_tasks
```

生成された `migration.sql` にデータコピーの SQL を追記：

```sql
-- 生成された SQL の後に追記
UPDATE tasks SET note = memo WHERE memo IS NOT NULL;
```

アプリ側を `note` を優先して読むように修正。

#### Step 2: 旧カラム削除

アプリ側が完全に `note` のみ使うことを確認してから：

```bash
# schema.prisma から memo を削除
npm run migrate:dev -- --name drop_memo_from_tasks
```

#### Step 3: 本番適用

```bash
npm run migrate:deploy:prod
```

---

## マイグレーションファイルの構成

```
prisma/
├── schema.prisma                   # スキーマ定義（単一ファイル）
├── migrations/
│   ├── 20260421052320_init/        # 初期テーブル作成
│   │   └── migration.sql
│   ├── 20260424XXXXXX_.../
│   │   └── migration.sql
│   └── migration_lock.toml         # DB プロバイダのロック
└── seed.ts                         # シードデータ
```

### ルール

1. `migration.sql` は**手動で編集してもよい**（データコピー SQL の追記など）
2. ただし、既に適用済みのマイグレーションは**絶対に編集しない**
3. マイグレーションファイルは必ず Git にコミットする
4. 本番では `migrate deploy` のみ使用する

---

## トラブルシューティング

### マイグレーションの不整合（drift）

ローカル DB とマイグレーションファイルの状態が一致しない場合：

```bash
# ローカル DB をリセットして全マイグレーションを再適用
npm run migrate:reset
```

### 本番でマイグレーションが失敗した場合

1. `npm run migrate:status:prod` でどのマイグレーションが失敗したか確認
2. 失敗したマイグレーションを手動で修正（新しいマイグレーションで対応）
3. `prisma migrate resolve --applied "20260430XXXXXX_..."` で手動マーク後、再実行

```bash
# 特定のマイグレーションを「適用済み」としてマーク
dotenv -e .env.prod -- prisma migrate resolve --applied "20260430XXXXXX_migration_name"
```
