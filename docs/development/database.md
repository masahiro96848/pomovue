# データベース設計

**更新日**: 2026-04-21

---

## 技術スタック

| 項目 | 内容 |
|------|------|
| DB | Supabase PostgreSQL |
| ORM | Prisma 7 |
| マイグレーション | Prisma Migrate |

---

## Prisma 設定

- スキーマ: `prisma/schema.prisma`
- 設定: `prisma.config.ts`
- 生成先: `src/generated/prisma`（`.gitignore` 対象）

### 接続構成

| 環境変数 | 用途 |
|---------|------|
| `DATABASE_URL` | Supabase Pooler 経由（PgBouncer / ポート 6543） |
| `DIRECT_URL` | 直接接続（マイグレーション用 / ポート 5432） |

---

## マイグレーション運用

```bash
make db-migrate NAME=add_xxx       # マイグレーション作成＆適用
make db-migrate-create NAME=add_xxx # SQL のみ生成（手動編集用）
make db-migrate-status             # 適用状況の確認
make db-migrate-reset              # 全リセット＆再適用（⚠ データ全削除）
make db-studio                     # Prisma Studio で GUI 確認
make db-deploy                     # 本番適用（CI/CD 用）
```

### マイグレーションルール

1. スキーマ変更は必ず `prisma/schema.prisma` を編集してから `make db-migrate` で生成する
2. 生成された SQL は `prisma/migrations/` にコミットする
3. RLS ポリシー等の Supabase 固有 SQL は `make db-migrate-create` で SQL を生成し、手動で追記する
4. 本番適用は `make db-deploy`（`prisma migrate deploy`）を使用する

---

## 命名規約

| 対象 | 規約 | 例 |
|------|------|-----|
| テーブル名 | snake_case（複数形） | `time_entries` |
| カラム名 | snake_case | `user_id`, `created_at` |
| Prisma モデル | PascalCase（単数形） | `TimeEntry` |
| Prisma フィールド | camelCase | `userId`, `createdAt` |

`@@map()` / `@map()` で DB 側は snake_case、Prisma 側は camelCase を維持する。

---

## シードデータ

開発用のダミーデータを `prisma/seed.ts` で管理する。

```bash
make db-seed     # シードデータを投入する
make db-reset    # DB リセット + マイグレーション再適用 + シード投入
```

### シードデータの内容

| モデル | 件数 | 内容 |
|--------|------|------|
| User | 1 | 開発ユーザー（dev@example.com） |
| Goal | 3 | 仕事・個人開発・健康 |
| Milestone | 2 | Q2 目標・MVP リリース |
| Task | 11 | 各ゴールに todo / in_progress / done 混在 |
| TimeEntry | 7 | 直近1週間分のポモドーロ・手動記録 |
| WeeklyReview | 1 | 週次レビューサンプル |

### 冪等性

全レコードは固定 UUID で `upsert` しているため、何度実行してもエラーにならない。
