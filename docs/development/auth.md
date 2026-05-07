# 認証・認可

**更新日**: 2026-05-02

---

## 概要

Supabase Auth を使用した認証基盤。Google OAuth によるソーシャルログインとメール/パスワード認証を提供する。

---

## 認証方式

### Google OAuth（推奨）

1. ユーザーがログイン/新規登録画面の「Google でログイン」ボタンをクリック
2. `useGoogleAuth` hook が `supabase.auth.signInWithOAuth({ provider: "google" })` を呼び出し
3. Google の認証画面にリダイレクト
4. 認証成功後、`/api/auth/callback` にリダイレクト（`code` パラメータ付き）
5. Callback Route が `exchangeCodeForSession(code)` でセッションを確立
6. `ensurePublicUser()` で `public.users` にレコードを確保（upsert）
7. `/tasks` にリダイレクト

### メール/パスワード

1. ユーザーがメールアドレスとパスワードを入力
2. API Route (`/api/auth/login` or `/api/auth/signup`) で Supabase Auth を呼び出し
3. `ensurePublicUser()` で `public.users` にレコードを確保

---

## 環境設定（Google OAuth）

### 1. Google Cloud Console

1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作成
2. OAuth 同意画面を設定
3. OAuth 2.0 クライアント ID を作成（Web アプリケーション）
4. 承認済みリダイレクト URI に Supabase の callback URL を追加

### 2. 環境変数

`.env` に以下を設定:

```
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### 3. Supabase ダッシュボード（本番）

Authentication > Providers > Google で Client ID / Secret を設定する。

---

## セッション管理

| 項目 | 内容 |
|------|------|
| セッション保持 | Supabase Auth（Cookie ベース） |
| トークン更新 | Supabase SDK が自動リフレッシュ |

### Cookie セキュリティ属性

`src/external/client/supabase/cookie-options.ts` で定数 `COOKIE_OPTIONS` を定義し、全 Supabase クライアント（server / middleware / auth callback）に適用している。

| 属性 | 値 | 説明 |
|------|-----|------|
| `httpOnly` | `true` | JavaScript からの Cookie アクセスを禁止（XSS 対策） |
| `secure` | 本番: `true` / 開発: `false` | HTTPS 接続時のみ Cookie を送信 |
| `sameSite` | `lax` | クロスサイトリクエストでの Cookie 送信を制限（CSRF 対策） |
| `path` | `/` | サイト全体で Cookie を有効化 |
| `maxAge` | `2592000`（30日間） | Cookie の有効期限 |

Supabase SDK が渡す `options` を `COOKIE_OPTIONS` でマージしているため、SDK 側の設定が優先される（スプレッド順序: `{ ...COOKIE_OPTIONS, ...options }`）。

---

## 認可

- API Routes では `supabase.auth.getUser()` でユーザーを取得・検証する
- Prisma クエリには必ず `userId` 条件を含め、他ユーザーのデータにアクセスできないようにする
- 将来的に Supabase RLS を併用する場合は `docs/development/database.md` に追記する
