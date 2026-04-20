# アーキテクチャ設計書

**更新日**: 2026-04-05

---

## 1. システム構成

```
┌──────────────────────┐          ┌──────────────────────┐
│      Frontend        │   HTTP   │      Backend         │
│  React Router v7     │◄────────►│   Rails 8 API        │
│  Vite / port 5173    │          │   port 3000          │
└──────────────────────┘          └──────────┬───────────┘
                                             │
                                    ┌────────▼────────┐
                                    │   PostgreSQL     │
                                    └─────────────────┘
```

ローカル開発環境は Docker Compose で管理。`db` / `backend` / `frontend` の 3 サービス構成。

---

## 2. 技術スタック

### バックエンド

| 要素 | 技術・ライブラリ | 備考 |
|------|----------------|------|
| フレームワーク | Rails 8（API モード）| |
| 言語 | Ruby | |
| 認証 | フルスクラッチ JWT | `bcrypt` + `jwt` gem |
| DB | PostgreSQL | ActiveRecord マイグレーション |
| テスト | RSpec + FactoryBot | |
| Lint | RuboCop（rubocop-rails-omakase）| |

### フロントエンド

| 要素 | 技術・ライブラリ | 備考 |
|------|----------------|------|
| フレームワーク | React Router v7 | |
| 言語 | TypeScript | |
| スタイリング | Tailwind CSS v4 + shadcn/ui | |
| グローバル状態管理 | React Context | 外部ライブラリ不使用 |
| サーバー状態管理 | useState/useEffect + カスタムフック | TanStack Query 不使用 |
| フォーム | React Hook Form + Zod | |
| HTTP クライアント | axios | `lib/client.ts` で一元管理 |
| ビルドツール | Vite | |

---

## 3. 認証アーキテクチャ

### 方針

- JWT を httpOnly Cookie（`_momentio_{env}`）で管理
- フロントエンドはトークンを直接扱わない（XSS 対策）
- SameSite=Lax で CSRF リスクを低減
- 本番環境では Secure 属性を付与

### フロー

```
[ユーザー] → ログイン / 新規登録
    │
    ▼
[Frontend] POST /api/v1/auth/sign_in or /sign_up
    │
    ▼
[Backend]
  1. User.authenticate でパスワード検証
  2. JwtService.encode(user_id: user.id) で JWT 生成
  3. Set-Cookie: _momentio_{env}=JWT (httpOnly, SameSite=Lax)
    │
    ▼
[Frontend] Cookie が自動保存 → 以降のリクエストで自動送信

[次回リクエスト]
    │
[Backend] Authentication concern
  1. Cookie から JWT を取り出す
  2. JwtService.decode で検証
  3. User を DB から取得 → current_user に設定
```

### フロントエンド側の認証管理

| ファイル | 役割 |
|---------|------|
| `providers/AuthProvider.tsx` | マウント時に `getMe` でセッション復元。`AuthContext` で認証状態を配信 |
| `hooks/useAuth.ts` | `useAuth()` で `AuthContext` を消費 |
| `services/session.ts` | `getMe` / `logout` のグローバルサービス層 |
| `lib/client.ts` | axios インスタンス + 401 時の自動ログアウト interceptor |
| `guards/RequireAuth.tsx` | 未認証ユーザーを `/login` へリダイレクト |
| `guards/GuestOnly.tsx` | 認証済みユーザーを `/home` へリダイレクト |

---

## 4. API 設計方針

- RESTful な URL 設計（`/api/v1/{resource}`）
- バージョニング（`v1`）で後方互換性を保つ
- 認証は `ApplicationController` の `before_action :authenticate_user!` で全体適用
- 認証不要なエンドポイントは `skip_before_action :authenticate_user!` で明示的に除外
- エラーレスポンスは `{ error: { code: "...", message: "..." } }` の形式で統一

### 現在のエンドポイント

| メソッド | パス | 認証 | 説明 |
|---------|------|-----|------|
| `POST` | `/api/v1/auth/sign_up` | 不要 | ユーザー登録 |
| `POST` | `/api/v1/auth/sign_in` | 不要 | ログイン |
| `DELETE` | `/api/v1/auth/sign_out` | 必要 | ログアウト |
| `GET` | `/api/v1/me` | 必要 | ログイン中ユーザー情報取得（`created_at` 含む） |
| `PATCH` | `/api/v1/me` | 必要 | プロフィール更新（名前・メール・タイムゾーン・振り返りサイクル開始日） |
| `PATCH` | `/api/v1/me/password` | 必要 | パスワード変更（`current_password` / `password` / `password_confirmation`） |
| `DELETE` | `/api/v1/me` | 必要 | アカウント削除（関連データごと削除・Cookie 破棄） |
| `GET` | `/api/v1/home/tasks` | 必要 | 今日やること（タスク・サマリー一括取得）|
| `POST` | `/api/v1/home/tasks` | 必要 | ホーム画面クイック追加（インボックスに Today タグ付きタスク作成）|
| `GET` | `/api/v1/home/badge_counts` | 必要 | サイドバーバッジ用カウント（today_count / inbox_count）|
| `GET` | `/api/v1/summary` | 必要 | サマリー（完了数・ストリーク・今週振り返り有無）|
| `GET` | `/api/v1/summary/weekly_trend` | 必要 | 直近 8 週間の週別完了タスク数トレンド |
| `GET` | `/api/v1/goals` | 必要 | ゴール一覧 |
| `POST` | `/api/v1/goals` | 必要 | ゴール作成 |
| `PATCH` | `/api/v1/goals/:id` | 必要 | ゴール更新 |
| `DELETE` | `/api/v1/goals/:id` | 必要 | ゴール削除 |
| `GET` | `/api/v1/goals/:id/tasks` | 必要 | タスク一覧 |
| `POST` | `/api/v1/goals/:id/tasks` | 必要 | タスク作成 |
| `PATCH` | `/api/v1/tasks/:id` | 必要 | タスク更新 |
| `DELETE` | `/api/v1/tasks/:id` | 必要 | タスク削除 |
| `PATCH` | `/api/v1/tasks/:id/status` | 必要 | タスクステータス更新 |
| `GET` | `/api/v1/weekly_reviews/:id/stats` | 必要 | 該当週の曜日別・ゴール別の完了数統計 |

---

## 5. フロントエンド設計方針

### ルーティング

React Router v7 の typed config（`routes.ts`）でルートを定義。

```
/                  ← ランディングページ（認証不要）
/login             ← GuestOnly レイアウト下
/signup            ← GuestOnly レイアウト下
/home              ← 今日やること（RequireAuth + AppLayout 下）
/task/inbox        ← インボックス（RequireAuth + AppLayout + task レイアウト下）
/task/goals        ← ゴール一覧（RequireAuth + AppLayout + task レイアウト下）
/task/goal/:id     ← ゴール詳細（RequireAuth + AppLayout + task レイアウト下）
/task/tomorrow     ← 明日の準備（RequireAuth + AppLayout 下）
/summary           ← サマリー（RequireAuth + AppLayout 下）
/settings          ← 設定（RequireAuth + AppLayout 下）
```

### データフェッチ

- サーバーデータの取得は useState/useEffect + カスタムフックパターンを使用
- ミューテーション（作成・更新・削除）も同パターンで管理
- API 関数は `api/{domain}/` に集約し、`API_ROUTES` 定数を使用

### 状態管理

| 種別 | 手段 |
|------|------|
| 認証状態（グローバル）| React Context（`AuthProvider`）|
| サーバーデータ | useState + useEffect（カスタムフック）|
| フォーム状態 | React Hook Form |
| UI の一時状態 | ローカル `useState` |

---

## 6. データモデル

### users テーブル

| カラム | 型 | 説明 |
|--------|---|------|
| `id` | bigint | PK |
| `name` | string | 表示名（最大 50 文字）|
| `email` | string | メールアドレス（一意・大文字小文字区別なし）|
| `password_digest` | string | bcrypt ハッシュ（has_secure_password）|
| `timezone` | string | タイムゾーン（必須）|
| `created_at` | datetime | |
| `updated_at` | datetime | |
