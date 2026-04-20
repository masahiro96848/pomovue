# データモデル定義書

**作成日**: 2026-03-17
**ER図**: [`docs/diagrams/erd/momentio_data_model.drawio`](../../docs/diagrams/erd/momentio_data_model.drawio)

---

## テーブル一覧

| テーブル | 説明 | 色分け |
|---------|------|-------|
| `users` | ユーザー情報 | 青 |
| `goals` | ゴール（タスクの整理単位）| 緑 |
| `tasks` | タスク | 緑 |
| `milestones` | マイルストーン | 緑 |

---

## テーブル定義

### users

ユーザー情報を管理するテーブル。

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| `id` | bigint | PK | 主キー |
| `email` | varchar(255) | NOT NULL, UNIQUE | メールアドレス |
| `name` | varchar(100) | NOT NULL | 表示名 |
| `password_digest` | varchar | NOT NULL | bcrypt ハッシュ |
| `timezone` | varchar(50) | | タイムゾーン（例: Asia/Tokyo）|
| `created_at` | timestamp | NOT NULL | 作成日時 |
| `updated_at` | timestamp | NOT NULL | 更新日時 |

---

### goals

タスクを束ねるゴールを管理するテーブル。

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| `id` | bigint | PK | 主キー |
| `user_id` | bigint | FK → users.id | 所有ユーザー |
| `name` | varchar(100) | NOT NULL | ゴール名 |
| `description` | text | | 説明 |
| `status` | varchar(20) | | ステータス（active / completed / archived）|
| `color` | varchar(20) | | 表示カラー（例: #3B82F6）|
| `deadline` | date | | 期限日 |
| `created_at` | timestamp | NOT NULL | 作成日時 |
| `updated_at` | timestamp | NOT NULL | 更新日時 |

---

### tasks

ゴールに属するタスクを管理するテーブル。

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| `id` | bigint | PK | 主キー |
| `goal_id` | bigint | FK → goals.id | 所属ゴール |
| `user_id` | bigint | FK → users.id | 担当ユーザー |
| `title` | varchar(200) | NOT NULL | タスク名 |
| `description` | text | | 詳細説明 |
| `status` | varchar(20) | | ステータス（todo / in_progress / done）|
| `priority` | varchar(20) | | 優先度（low / medium / high）|
| `category` | varchar(50) | | カテゴリ |
| `deadline` | date | | 期限日 |
| `added_to_today_at` | timestamp | | 「今日やること」に明示的に追加した日時（Things 3 風の Today タグ） |
| `completed_at` | timestamp | | 完了日時 |
| `created_at` | timestamp | NOT NULL | 作成日時 |
| `updated_at` | timestamp | NOT NULL | 更新日時 |

---

## リレーション

| 関係 | カーディナリティ | 説明 |
|------|----------------|------|
| users → goals | 1対多 | 1ユーザーは複数のゴールを持つ |
| users → tasks | 1対多 | 1ユーザーは複数のタスクを持つ |
| goals → tasks | 1対多 | 1ゴールは複数のタスクを持つ |
