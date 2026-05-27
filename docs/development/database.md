# データベース設計

**更新日**: 2026-05-21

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
| `20260505023429_make_focus_level_nullable` | TimeEntry の focusLevel を nullable に変更 |
| `20260505034508_simplify_task_priority` | Task の priority を簡略化 |
| `20260509032245_add_fcm_tokens_and_pomodoro_schedules` | FCM トークン・ポモドーロスケジュールテーブル追加 |
| `20260509032424_add_fcm_pomodoro_rls` | fcm_tokens・pomodoro_schedules の RLS ポリシー設定 |
| `20260510021611_add_user_soft_delete` | User モデルに `deleted_at` カラム追加（論理削除） |
| `20260510021639_update_users_rls_soft_delete` | users の RLS ポリシーに `deleted_at IS NULL` 条件追加 |
| `20260510120000_simplify_task_model` | Task モデルの簡略化 |
| `20260511070954_grant_service_role_pomodoro_tables` | service_role に pomodoro_schedules・fcm_tokens へのアクセス権限付与 |
| `20260511131159_replace_mood_reflection_with_review_notes` | WeeklyReview の mood を削除し achievement/improvement/nextAction に変更 |
| `20260512144547_add_fcm_token_id_to_pomodoro_schedules` | PomodoroSchedule に fcm_token_id（FK → fcm_tokens）を追加 |
| `20260513102517_add_session_start_to_pomodoro_schedules` | PomodoroSchedule に session_start カラム追加（クロスコンテキスト記録用） |
| `20260514010000_add_unique_constraint_to_time_entries` | TimeEntry にユニーク制約 `(user_id, task_id, started_at)` 追加（二重記録防止） |
| `20260520060940_add_memo_to_weekly_review` | WeeklyReview に memo カラム追加（ひとことメモ） |
| `20260521000000_remove_achievement_improvement` | WeeklyReview から achievement・improvement カラムを削除 |
| `20260526033959_add_weekly_pomodoro_goal` | User.weeklyPomodoroGoal と WeeklyReview.goalSnapshot を追加（いずれも nullable Int、1..50 CHECK 制約付き） |
| `20260526093423_add_onboarding_fields` | User に usagePurpose・onboardedAt を追加（オンボーディング）。既存ユーザーには `onboarded_at = created_at` をバックフィルし、再オンボーディングを表示しない |
| `20260527001051_backfill_user_metadata_pmv_onboarded` | 既存オンボーディング完了ユーザーの auth.users.raw_user_meta_data に `pmv_onboarded: true` をマージ。middleware が DB を叩かずに onboarding 判定できるようにする |
| `20260527122956_remove_milestones` | Milestone テーブル / MilestoneStatus enum / Task.milestoneId を削除（タイムボックスモデルへの移行）。既存マイルストーン + タスクの milestoneId は破棄され、タスクは goalId で保持される |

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
| users | o | — | o | — | `id = auth.uid() AND deleted_at IS NULL` |
| goals | o | o | o | o | `user_id = auth.uid()` |
| tasks | o | o | o | o | `user_id = auth.uid()` |
| time_entries | o | o | o | o | `user_id = auth.uid()` |
| weekly_reviews | o | o | o | o | `user_id = auth.uid()` |
| fcm_tokens | o | o | o | o | `user_id = auth.uid()` |
| pomodoro_schedules | o | o | o | o | `user_id = auth.uid()` |

- users の INSERT は Auth トリガー経由のみ（アプリからは不要）
- users の DELETE は論理削除（`deleted_at` カラム）で対応。物理削除は行わない

---

## 論理削除（ソフトデリート）

### 概要

User モデルに `deletedAt` カラムを持ち、アカウント削除時は物理削除せず `deletedAt` に日時をセットする。

| 状態 | `deletedAt` |
|------|-------------|
| アクティブ | `null` |
| 論理削除済み | 削除日時 |

### アクセス制御

- 退会時に `auth.users` を物理削除 → Supabase Auth での認証自体が不可能になる
- `isDeletedEmail()` でサインアップ・ログイン時に退会済みメールをブロック（汎用エラーメッセージで返す）
- `requireAuth()` で `deletedAt` をチェックし、論理削除済みユーザーのAPIアクセスをブロック（防御的）
- RLS ポリシーに `deleted_at IS NULL` 条件を追加（防御的）

### 退会フロー

1. `prisma.user.update({ data: { deletedAt: new Date() } })` で `public.users` を論理削除
2. `supabase.auth.signOut()` でセッション破棄
3. `adminClient.auth.admin.deleteUser()` で `auth.users` を物理削除
4. 関連データ（goals, tasks 等）は `public.users` に紐づいたまま保持

### 再登録ブロック

退会済みユーザーは同じメールアドレスでの再登録・ログインをブロックする。
`public.users` に `deletedAt` がセットされたレコードが残っているため、`isDeletedEmail(email)` でチェック可能。
セキュリティ上、通常の認証失敗と同じ汎用メッセージを返す（ユーザー列挙攻撃の防止）。

### 将来対応

- 猶予期間経過後の物理削除バッチ（pg_cron / Edge Function）
- GDPR 対応の即時物理削除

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

## ユニーク制約

### time_entries: `uq_time_entry_session`

```
@@unique([userId, taskId, startedAt], name: "uq_time_entry_session")
```

**目的**: ポモドーロの二重記録防止。

クライアント（`autoRecord`）とサーバー（Edge Function `ensureTimeEntry`）の2経路で TimeEntry を作成するため、同一セッションの重複 INSERT を DB レベルで防止する。制約違反時はエラーとして扱わず、サイレントに無視する。

詳細は `docs/development/pomodoro-timer.md`「タイムエントリー自動記録アーキテクチャ」を参照。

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

---

## スキーマ拡張の履歴と計画（オンボーディング / 週間目標 / 分析強化）

> #434 / #435 は実装済み。Phase 2 以降のテーブルは設計合意済みで未実装。

### User テーブルの拡張

| カラム | 型 | デフォルト | 用途 | 関連 Issue | 状態 |
|--------|---|-----------|------|-----------|------|
| `weeklyPomodoroGoal` | `Int?` | `null` | 現在の週間ポモドーロ目標。null = 未設定 | #434 | 実装済み |
| `usagePurpose` | `String? @db.VarChar(20)` | `null` | オンボーディングで選択した利用目的。値: `"study"` / `"work"` / `"side_project"` / `"exam"` / `"creative"` / `"hobby"` / `"health"` / `"other"` | #435 | 実装済み |
| `onboardedAt` | `DateTime?` | `null` | オンボーディング完了 or スキップ日時。null = 未完了。リダイレクト判定に使用 | #435 | 実装済み |

#### 既存ユーザーへのバックフィル

`add_onboarding_fields` マイグレーションで以下を実行し、既存ユーザーには再オンボーディングを表示しない:

```sql
UPDATE "users" SET "onboarded_at" = "created_at" WHERE "onboarded_at" IS NULL;
```

新規ユーザーは `onboardedAt = null` の状態で作成され、`/onboarding` へリダイレクトされる。

### WeeklyReview テーブルの拡張

| カラム | 型 | デフォルト | 用途 | 関連 |
|--------|---|-----------|------|------|
| `goalSnapshot` | `Int?` | `null` | その週の目標スナップショット。週の最初のポモドーロ完了時に `User.weeklyPomodoroGoal` から記録 | #434 |
| `actionResult` | `Enum?` (`done` / `partial` / `not_done`) | `null` | 前週ネクストアクションの自己評価 | Phase 2 |

#### `goalSnapshot` 採用の理由

- 週の途中で目標を変えても、過去の達成率がそのまま残る
- 「3週連続達成」のストリーク計算が各週の `goalSnapshot` で正確に判定できる
- Settings の変更時に「今週から適用」「来週から適用」を選択可能（適用タイミング設計）

| タイミング | 処理 |
|-----------|------|
| 週の最初のポモドーロ完了時 | WeeklyReview が無ければ作成し `goalSnapshot = User.weeklyPomodoroGoal` を記録 |
| Settings で「来週から適用」 | `User.weeklyPomodoroGoal` のみ更新。今週の `goalSnapshot` は変更しない |
| Settings で「今週から適用」 | `User.weeklyPomodoroGoal` を更新 + 今週の `goalSnapshot` も上書き |
| Review の達成率計算 | `WeeklyReview.goalSnapshot` を基準（User の現在値は使わない） |
| Today バナーの進捗 | 今週の `goalSnapshot` を優先。無ければ `User.weeklyPomodoroGoal` |

### 新規テーブル: `WeeklyChallenge`（Phase 2）

| カラム | 型 | 説明 |
|--------|---|------|
| `id` | `String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid` | |
| `userId` | `String @db.Uuid` | FK → User |
| `weekStartDate` | `Date` | チャレンジ対象週の月曜日 |
| `type` | `Enum` (`fill_day` / `keep_focus` / `reduce_interruption` / `revive_goal` / `improve_estimate`) | |
| `targetValue` | `Int` | 達成条件の値 |
| `status` | `Enum` (`pending` / `accepted` / `skipped` / `completed`) | |
| `createdAt` / `updatedAt` | `DateTime` | |

RLS: `user_id = auth.uid()` で SELECT/INSERT/UPDATE/DELETE。

### マイグレーション順序

1. `add_weekly_pomodoro_goal` — User.weeklyPomodoroGoal + WeeklyReview.goalSnapshot（#434 で実施済み）
2. `add_onboarding_fields` — User.purpose + User.onboardedAt（#435 で実施済み）
3. `add_weekly_review_action_result` — WeeklyReview.actionResult（Phase 2）
4. `add_weekly_challenges` — WeeklyChallenge テーブル（Phase 2）

### 設計方針

- インサイト・月次ダイジェスト・成長レポートなどの**分析データは DB に保存せず、API でリクエスト時に都度計算する**
- カラム追加は必要最小限。集計データはすべてサーバーサイド計算で導出
