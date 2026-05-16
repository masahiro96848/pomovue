# 環境構成

**更新日**: 2026-05-16

---

## 環境一覧

| 環境 | Supabase | Vercel | DB | 用途 |
|------|----------|--------|----|------|
| local | Docker（ローカル） | なし（localhost:3000） | ローカル PostgreSQL | 日常開発 |
| preview | pomovue-dev | Preview デプロイ（PR ごと） | pomovue-dev の DB | PR レビュー・動作確認 |
| production | pomovue-prod | Production デプロイ（main マージ） | pomovue-prod の DB | 本番環境 |

---

## 環境変数ファイル

| ファイル | 用途 | Git 管理 |
|----------|------|----------|
| `.env.local` | ローカル開発用（Docker Supabase 接続） | `.gitignore` 対象 |
| `.env.dev` | preview DB 操作用（ローカルから `migrate:deploy:dev` 実行時） | `.gitignore` 対象 |
| `.env.prod` | 本番 DB 操作用（ローカルから `migrate:deploy:prod` 実行時） | `.gitignore` 対象 |
| `.env.example` | 環境変数のテンプレート | Git 管理 |

---

## 必要な環境変数

### Supabase / DB

| 変数名 | 公開範囲 | 説明 |
|--------|----------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | クライアント | Supabase プロジェクト URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | クライアント | Supabase anon キー |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバーのみ | Supabase service role キー |
| `DATABASE_URL` | サーバーのみ | PgBouncer 経由接続（ポート 6543） |
| `DIRECT_URL` | サーバーのみ | 直接接続（ポート 5432 / マイグレーション用） |

### サイト URL

| 変数名 | 公開範囲 | 説明 |
|--------|----------|------|
| `NEXT_PUBLIC_SITE_URL` | クライアント | OAuth コールバック URL |
| `NEXT_PUBLIC_APP_URL` | クライアント | OGP・sitemap・robots 用 URL |

### Firebase（FCM Push 通知）

| 変数名 | 公開範囲 | 説明 |
|--------|----------|------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | クライアント | Firebase API キー |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | クライアント | Firebase Auth ドメイン |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | クライアント | Firebase プロジェクト ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | クライアント | Firebase Storage バケット |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | クライアント | Firebase Messaging 送信者 ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | クライアント | Firebase アプリ ID |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | クライアント | FCM Web Push 証明書キー |

### Sentry（エラー監視）

| 変数名 | 公開範囲 | 説明 |
|--------|----------|------|
| `NEXT_PUBLIC_SENTRY_DSN` | クライアント | Sentry DSN |
| `SENTRY_ORG` | サーバーのみ | Sentry 組織名 |
| `SENTRY_PROJECT` | サーバーのみ | Sentry プロジェクト名 |
| `SENTRY_AUTH_TOKEN` | サーバーのみ | ソースマップアップロード用トークン |

### Google Analytics

| 変数名 | 公開範囲 | 説明 |
|--------|----------|------|
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | クライアント | Google Analytics 測定 ID |

---

## ローカル環境（Docker Supabase）

### 前提

- Docker Desktop がインストール済み
- Supabase CLI がインストール済み

### セットアップ

```bash
# Supabase CLI のインストール（未インストールの場合）
brew install supabase/tap/supabase

# ローカル Supabase を起動
supabase start
```

`supabase start` 完了後、以下の情報が表示される：

```
API URL: http://127.0.0.1:54321
anon key: eyJ...
service_role key: eyJ...
DB URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

### .env.local の設定

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase start で表示された anon key>
SUPABASE_SERVICE_ROLE_KEY=<supabase start で表示された service_role key>
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> Firebase・Sentry・GA の変数はローカルでも設定が必要。`.env.example` を参照して `.env.local` にコピーすること。

### ローカル DB にマイグレーション適用

```bash
npm run migrate:dev
```

### ローカル Supabase の操作

```bash
supabase start      # 起動
supabase stop       # 停止
supabase stop --no-backup  # 停止（データも削除）
supabase status     # 状態確認（URL・キー表示）
```

### DB トリガーの適用

ローカル Supabase では、`supabase/seed.sql` にトリガーを記述しておくと `supabase start` 時に自動適用される。
または Supabase Studio（`http://127.0.0.1:54323`）の SQL Editor で手動実行する。

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## Preview 環境（Vercel + pomovue-dev）

### 概要

PR を作成すると Vercel が自動で Preview デプロイを行う。Preview 環境は pomovue-dev の Supabase プロジェクトに接続する。

### Vercel 環境変数の設定

Vercel ダッシュボード → Settings → Environment Variables で、**Preview** 環境に pomovue-dev の値を設定する。

### マイグレーション自動適用

staging ブランチへのマージ時に `prisma/migrations/` に変更があれば、GitHub Actions が pomovue-dev DB にマイグレーションを自動適用する。

手動で適用する場合:

```bash
npm run migrate:deploy:dev    # preview DB にマイグレーション適用
npm run migrate:status:dev    # preview DB の適用状況を確認
```

### Edge Function 自動デプロイ

staging ブランチへのマージ時に `supabase/functions/**` に変更があれば、GitHub Actions が pomovue-dev に Edge Function を自動デプロイする。

---

## Production 環境（Vercel + pomovue-prod）

### Vercel 環境変数の設定

Vercel ダッシュボード → Settings → Environment Variables で、**Production** 環境に pomovue-prod の値を設定する。

### デプロイフロー

```
main ブランチにマージ → Vercel が自動で Production デプロイ
```

### マイグレーション自動適用

main ブランチへのマージ時に `prisma/migrations/` に変更があれば、GitHub Actions が pomovue-prod DB にマイグレーションを自動適用する。

手動で適用する場合:

```bash
npm run migrate:deploy:prod    # 本番 DB にマイグレーション適用
npm run migrate:status:prod    # 本番 DB の適用状況を確認
```

### Edge Function 自動デプロイ

main ブランチへのマージ時に `supabase/functions/**` に変更があれば、GitHub Actions が pomovue-prod に Edge Function を自動デプロイする。

---

## デプロイフロー全体像

```
feature ブランチで開発
  ↓
PR 作成 → CI（lint / typecheck / test / build）
  ↓
Vercel Preview URL で動作確認
  ↓
staging にマージ
  → DB マイグレーション自動適用（pomovue-dev）
  → Edge Function 自動デプロイ（pomovue-dev）
  ↓
staging → main の PR 作成
  ↓
main にマージ
  → Vercel Production 自動デプロイ
  → DB マイグレーション自動適用（pomovue-prod）
  → Edge Function 自動デプロイ（pomovue-prod）
  ↓
動作確認チェックリスト実行
```

---

## npm スクリプト一覧

| コマンド | env ファイル | 用途 |
|----------|-------------|------|
| `npm run migrate:dev` | `.env.local` | マイグレーション生成 + ローカル DB に適用 |
| `npm run migrate:deploy:dev` | `.env.dev` | preview DB にマイグレーション適用 |
| `npm run migrate:status:dev` | `.env.dev` | preview DB の適用状況を確認 |
| `npm run migrate:deploy:prod` | `.env.prod` | 本番 DB にマイグレーション適用 |
| `npm run migrate:status:prod` | `.env.prod` | 本番 DB の適用状況を確認 |
| `npm run seed` | `.env.local` | テストデータ投入（ローカル専用） |
