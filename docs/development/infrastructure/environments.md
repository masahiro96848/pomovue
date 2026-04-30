# 環境構成

**更新日**: 2026-04-30

---

## 環境一覧

| 環境 | Supabase | Vercel | DB | 用途 |
|------|----------|--------|----|------|
| local | Docker（ローカル） | なし | ローカル PostgreSQL | 日常開発 |
| preview | pomovue-dev | Preview デプロイ | pomovue-dev の DB | PR レビュー・動作確認 |
| prod | pomovue-prod | Production デプロイ | pomovue-prod の DB | 本番環境 |

---

## 環境変数ファイル

| ファイル | 用途 | Git 管理 |
|----------|------|----------|
| `.env` | ローカル開発用 | `.gitignore` 対象 |
| `.env.prod` | 本番環境用（ローカルからのマイグレーション実行に使用） | `.gitignore` 対象 |
| `.env.example` | 環境変数のテンプレート | Git 管理 |

### 必要な環境変数

| 変数名 | 公開範囲 | 説明 |
|--------|----------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | クライアント | Supabase プロジェクト URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | クライアント | Supabase anon キー |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバーのみ | Supabase service role キー |
| `DATABASE_URL` | サーバーのみ | PgBouncer 経由接続（ポート 6543） |
| `DIRECT_URL` | サーバーのみ | 直接接続（ポート 5432 / マイグレーション用） |
| `NEXT_PUBLIC_SITE_URL` | クライアント | サイト URL |

---

## ローカル環境（Docker Supabase）

### 前提

- Docker Desktop がインストール済み
- Supabase CLI がインストール済み

### セットアップ

```bash
# Supabase CLI のインストール（未インストールの場合）
brew install supabase/tap/supabase

# プロジェクトルートで Supabase を初期化（初回のみ）
supabase init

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

### .env の設定（ローカル用）

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase start で表示された anon key>
SUPABASE_SERVICE_ROLE_KEY=<supabase start で表示された service_role key>
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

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

| 変数 | 値 |
|------|-----|
| `NEXT_PUBLIC_SUPABASE_URL` | pomovue-dev の URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | pomovue-dev の anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | pomovue-dev の service role key |
| `DATABASE_URL` | pomovue-dev の PgBouncer 接続文字列 |
| `DIRECT_URL` | pomovue-dev の直接接続文字列 |

### Preview へのマイグレーション適用

Preview 環境（pomovue-dev）のマイグレーションは、ローカルで `npm run migrate:dev` を実行した時点で適用済み。
現在は `.env` が pomovue-dev を向いているため、ローカル開発と Preview で同じ DB を共有している。

> **注意**: ローカルを Docker に切り替えた後は、pomovue-dev へのマイグレーション適用用に別コマンドが必要になる。

---

## Production 環境（Vercel + pomovue-prod）

### Vercel 環境変数の設定

Vercel ダッシュボード → Settings → Environment Variables で、**Production** 環境に pomovue-prod の値を設定する。

### デプロイフロー

```
main ブランチにマージ → Vercel が自動で Production デプロイ
```

### 本番マイグレーション

```bash
# 本番 DB のマイグレーション状況を確認
npm run migrate:status:prod

# 本番 DB にマイグレーションを適用
npm run migrate:deploy:prod
```

---

## npm スクリプト一覧

| コマンド | 環境 | 用途 |
|----------|------|------|
| `npm run migrate:dev` | local（`.env`） | マイグレーション生成 + 適用 |
| `npm run migrate:deploy:prod` | prod（`.env.prod`） | 本番マイグレーション適用 |
| `npm run migrate:status:prod` | prod（`.env.prod`） | 本番マイグレーション状況確認 |
