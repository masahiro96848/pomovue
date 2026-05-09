# データベース設計

**更新日**: 2026-05-09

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

### 環境別コマンド

| コマンド | 環境 | 用途 |
|---------|------|------|
| `npm run migrate:dev` | ローカル（`.env.local`） | マイグレーション作成＆適用 |
| `npm run migrate:deploy:dev` | preview（`.env.dev`） | マイグレーション適用 |
| `npm run migrate:status:dev` | preview（`.env.dev`） | 適用状況の確認 |
| `npm run migrate:deploy:prod` | 本番（`.env.prod`） | マイグレーション適用 |
| `npm run migrate:status:prod` | 本番（`.env.prod`） | 適用状況の確認 |
| `npm run studio` | — | Prisma Studio で GUI 確認 |

### マイグレーションルール

1. スキーマ変更は必ず `prisma/schema.prisma` を編集してから `npm run migrate:dev -- --name xxx` で生成する
2. 生成された SQL は `prisma/migrations/` にコミットする
3. RLS ポリシー等の Supabase 固有 SQL は `--create-only` で SQL を生成し、手動で追記する
4. preview / 本番適用は `npm run migrate:deploy:dev` / `npm run migrate:deploy:prod` を使用する
5. 本番では `migrate dev` を**絶対に使わない**（データロスのリスク）

### 現在のマイグレーション構成

| ファイル | 内容 |
|---------|------|
| `20260501015228_init` | 全テーブル・enum・インデックスの作成 |
| `20260501041359_add_rls_policies` | RLS 有効化・GRANT・ポリシー設定 |
| `20260509032245_add_fcm_tokens_and_pomodoro_schedules` | FCM トークン・ポモドーロスケジュールテーブル追加 |
| `20260509032424_add_fcm_pomodoro_rls` | fcm_tokens・pomodoro_schedules の RLS ポリシー設定 |

---

## RLS（Row Level Security）

### 概要

全テーブルに RLS を有効化し、認証済みユーザーが自分のデータのみ CRUD できるポリシーを設定している。

**Prisma は `service_role` で接続するため RLS をバイパスする。** アプリのセキュリティは API Route 内の `requireAuth()` + `userId` フィルタリングが担い、RLS は防御の追加層（多層防御）として機能する。

### パフォーマンス最適化

- `(select auth.uid())` — サブクエリで囲みクエリごとに1回だけ評価
- `TO authenticated` — 未認証リクエストはポリシー評価をスキップ
- `user_id` カラムに `@@index([userId])` を設定済み

### テーブル別ポリシー

| テーブル | SELECT | INSERT | UPDATE | DELETE | 条件 |
|---------|--------|--------|--------|--------|------|
| users | o | — | o | — | `id = auth.uid()` |
| goals | o | o | o | o | `user_id = auth.uid()` |
| milestones | o | o | o | o | `user_id = auth.uid()` |
| tasks | o | o | o | o | `user_id = auth.uid()` |
| time_entries | o | o | o | o | `user_id = auth.uid()` |
| weekly_reviews | o | o | o | o | `user_id = auth.uid()` |
| fcm_tokens | o | o | o | o | `user_id = auth.uid()` |
| pomodoro_schedules | o | o | o | o | `user_id = auth.uid()` |

- users の INSERT は Auth トリガー経由のみ（アプリからは不要）
- users の DELETE は設定画面のアカウント削除で service_role 経由で実行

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

開発用のダミーデータを `prisma/seed.ts` で管理する。ペルソナ別にファイルを分割。

```bash
npm run seed     # シードデータを投入する
```

### ペルソナ

| ペルソナ | メール | 用途 |
|---------|--------|------|
| パワーユーザー | test001@sample.com | インサイト・振り返りの充実表示 |
| 新規ユーザー | test002@sample.com | オンボーディング・空状態の確認 |
| カジュアルユーザー | test003@sample.com | 機能ゲート解放の境目テスト |

### ファイル構成

```
prisma/
├── seed.ts                      # エントリポイント
└── seed/
    ├── auth.ts                  # ユーザー作成・削除
    ├── client.ts                # Prisma / Supabase Admin クライアント
    ├── helpers.ts               # ユーティリティ関数
    ├── types.ts                 # 型定義
    └── personas/
        ├── power-user.ts        # パワーユーザーのデータ
        ├── new-user.ts          # 新規ユーザーのデータ
        └── casual-user.ts       # カジュアルユーザーのデータ
```
