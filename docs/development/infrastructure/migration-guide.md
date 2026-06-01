# マイグレーションガイド（Drizzle + Turso）

**更新日**: 2026-06-01
**対象スタック**: Drizzle ORM + Drizzle Kit / Turso (libSQL)

> スキーマ定義・命名規約は [drizzle-conventions.md](../drizzle-conventions.md)、DB 設計は [database.md](../database.md) を正とする。本書は **マイグレーションの運用手順（生成・適用・ロールバック・破壊的変更・トラブルシュート）** に絞る。

---

## コマンド一覧

| コマンド | 環境 | 用途 |
|----------|------|------|
| `npm run db:generate -- --name {説明}` | - | スキーマ差分から migration SQL を生成（`drizzle/` に出力。DB には適用しない） |
| `npm run db:generate -- --custom --name {説明}` | - | 空の SQL を生成（CHECK 制約・データ移行など手書き用） |
| `npm run db:migrate` | local | 未適用のマイグレーションをローカル DB に適用 |
| `npm run db:migrate:dev` | preview | preview Turso DB に適用 |
| `npm run db:migrate:prod` | production | 本番 Turso DB に適用 |
| `npm run db:studio` | - | Drizzle Studio で DB を GUI 閲覧 |
| `npm run db:push` | local のみ | スキーマを DB に直接反映（履歴を残さない。**本番禁止**） |

### `generate` と `migrate` / `push` の違い

| | `db:generate` | `db:migrate` | `db:push` |
|---|---|---|---|
| SQL ファイル生成 | する（`drizzle/`） | しない | しない |
| DB 適用 | しない | する（履歴を記録） | する（履歴を残さない） |
| 用途 | 差分の確認・コミット | **開発〜本番（履歴管理）** | **ローカルの即時反映のみ** |

> `db:push` はスキーマと migration history がずれるため、**preview / 本番では絶対に使わない**。

---

## マイグレーション実行前の確認事項

| # | 確認項目 | 確認方法 |
|---|----------|----------|
| 1 | 接続先の DB が正しいか | `.dev.vars` / `.env.local` の `TURSO_DATABASE_URL` を確認 |
| 2 | 生成された SQL の内容が意図通りか | `drizzle/XXXX_*.sql` を目視確認 |
| 3 | 破壊的変更（カラム削除・型変更・テーブル再構築）がないか | SQL に `DROP` / テーブル再作成がないこと（SQLite は ALTER 制約が強く再構築になりやすい） |
| 4 | 本番適用前に未適用分を把握したか | 既存の `drizzle/` と本番 DB の適用状況を確認 |
| 5 | 本番適用は `db:migrate:prod` を使っているか | `db:push` を本番で使わない |

> **推奨運用**: `db:generate` で SQL を生成 → 中身を確認 → `db:migrate` でローカル適用、の順に必ず分ける。生成と適用を一気にやらない。

---

## 日常の開発フロー

### 1. テーブル作成・カラム追加

```bash
# 1. src/external/db/drizzle.ts を編集
#    例: tasks に memo カラムを追加
#      memo: text("memo"),

# 2. マイグレーション SQL を生成（適用しない）
npm run db:generate -- --name add_memo_to_tasks
# → drizzle/0007_add_memo_to_tasks.sql + drizzle/meta/ が生成される

# 3. 生成された SQL を確認
#    drizzle/0007_add_memo_to_tasks.sql

# 4. 問題なければローカル DB に適用
npm run db:migrate
```

### 2. コミット + PR

```bash
git add src/external/db/drizzle.ts drizzle/
git commit -m "db: tasks テーブルに memo カラムを追加"
```

> `drizzle/`（SQL + `meta/`）は**必ずコミットする**。

### 3. preview / 本番適用

```bash
npm run db:migrate:dev    # preview Turso DB（通常は GitHub Actions が自動実行）
npm run db:migrate:prod   # 本番 Turso DB（main マージ時に GitHub Actions が自動実行）
```

---

## ロールバック

Drizzle Kit には down マイグレーション（自動ロールバック）が無い。状況に応じて対処する。

### まだコミット/適用していない場合（ローカルのみ）

生成した migration ファイルを削除し、スキーマを元に戻す。

```bash
# 直前に生成した migration を取り消す
rm drizzle/0007_add_memo_to_tasks.sql
# drizzle/meta/ のスナップショット（_journal.json / 0007_snapshot.json）も併せて戻す
git checkout drizzle/meta src/external/db/drizzle.ts
```

ローカル DB を作り直す場合は libSQL ファイルを削除して再適用する。

```bash
rm -f local.db
npm run db:migrate
```

### 既に preview / 本番へ適用済みの場合

**逆マイグレーション（forward）** で対処する。元に戻す変更をスキーマに加え、新しいマイグレーションとして生成・適用する。

```bash
# 1. src/external/db/drizzle.ts を修正（カラム削除など）
# 2. 新しいマイグレーションを生成
npm run db:generate -- --name revert_memo_from_tasks
# 3. 適用
npm run db:migrate        # local
npm run db:migrate:prod   # 本番
```

> 本番 Turso DB を作り直す（drop して再適用）操作は**絶対に行わない**。データが全て失われる。

---

## 破壊的変更の手順

SQLite（Turso）は `ALTER TABLE` の制約が強く、カラム型変更などは**テーブル再構築**になることがある。データロスのリスクがある変更は段階的に行う。

### 例: カラム名変更（`memo` → `note`）

#### Step 1: 新カラム追加 + データコピー

```bash
# drizzle.ts に note カラムを追加（memo は残す）
npm run db:generate -- --name add_note_to_tasks
```

データコピーが必要なら `--custom` で SQL を追記する。

```bash
npm run db:generate -- --custom --name backfill_note_from_memo
# → 生成された空 SQL に手書き
#   UPDATE tasks SET note = memo WHERE memo IS NOT NULL;
```

アプリ側を `note` 優先で読むよう修正してデプロイ。

#### Step 2: 旧カラム削除

アプリが完全に `note` のみ使うことを確認してから、`drizzle.ts` から `memo` を削除して生成・適用する。

```bash
npm run db:generate -- --name drop_memo_from_tasks
npm run db:migrate
```

> SQLite ではカラム削除が ALTER で直接できずテーブル再構築になる場合がある。生成 SQL を必ず確認すること。

---

## マイグレーションファイルの構成

```
drizzle/
├── 0000_init.sql                # 初期テーブル作成
├── 0001_xxx.sql
├── ...
└── meta/
    ├── _journal.json            # 適用順・ハッシュの台帳
    └── 0000_snapshot.json       # 各時点のスキーマスナップショット
```

スキーマ定義は `src/external/db/drizzle.ts`（単一ファイルに全テーブル + リレーション）。

### ルール

1. `--custom` で生成した SQL は手書きしてよい（データコピー・CHECK 制約など）
2. 既に適用済みのマイグレーション SQL / `meta/` は**絶対に編集しない**
3. `drizzle/`（SQL + `meta/`）は必ず Git にコミットする
4. preview / 本番では `db:migrate:dev` / `db:migrate:prod` のみ使用する（`db:push` 禁止）

---

## トラブルシューティング

### スキーマと DB のズレ（drift）

ローカル DB とマイグレーション状態が一致しない場合は、ローカル libSQL ファイルを作り直して全マイグレーションを再適用する。

```bash
rm -f local.db
npm run db:migrate
```

> `db:push` で直接いじった後にこの状態になりやすい。`db:push` はあくまでローカルの試行用に留め、最終的な差分は必ず `db:generate` で migration 化する。

### 生成 SQL が想定外（不要な再構築が出る）

- `drizzle.ts` の差分が意図通りか確認する（型・default・nullable の変更は再構築を誘発しやすい）
- 不要な migration は削除し、`drizzle/meta` のスナップショットを `git checkout` で戻してから生成し直す

### 本番適用が途中で失敗した場合

1. 生成 SQL を分割し、失敗箇所を切り分ける
2. 修正は**新しいマイグレーション**として追加する（適用済み SQL は編集しない）
3. データ整合が必要なら `--custom` で補正 SQL を追加して再適用する
