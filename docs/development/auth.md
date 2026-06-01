# 認証・認可

**更新日**: 2026-05-31
**対象スタック**: Better Auth（Cookie + Bearer）+ Hono + Drizzle + Turso

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの認証・認可を定義する。セットアップ手順・Drizzle アダプタ・Hono 統合の詳細は [better-auth-setup.md](./better-auth-setup.md) に分離。旧スタック（Supabase Auth）からの移行は #482 関連 Issue で進行中。

---

## 1. 概要

**Better Auth** を認証基盤に採用する。Google OAuth によるソーシャルログインとメール/パスワード認証を提供し、**Web は Cookie セッション・Mobile は Bearer Token** の両方に対応する。

- 認証ロジックは Hono の `/api/auth/*` に Better Auth handler を委譲
- セッション検証は Hono の auth middleware で行い `c.set("userId", ...)` する
- user / session / account テーブルは Better Auth + Drizzle adapter が管理（Turso 上）

---

## 2. 認証方式

### Google OAuth（推奨）

1. ユーザーがログイン/新規登録画面の「Google でログイン」をクリック
2. Web クライアントが Better Auth の OAuth 開始エンドポイントへ遷移
3. Google の認証画面にリダイレクト
4. 認証成功後、Better Auth の callback（`/api/auth/callback/google`）がセッションを確立
5. user / account レコードを Better Auth が upsert
6. アプリのトップ（`/tasks` 等）へリダイレクト

### メール / パスワード

1. メールアドレスとパスワードを入力
2. Better Auth の `/api/auth/sign-up` / `/api/auth/sign-in` を呼ぶ
3. Better Auth が user / session を作成

---

## 3. セッション管理（Cookie / Bearer 両対応）

| クライアント | 方式 | 送信方法 |
|-------------|------|---------|
| Web（Vite + React Router） | Cookie セッション | `credentials: "include"` で Cookie を自動送信 |
| Mobile（React Native, 将来） | Bearer Token | `Authorization: Bearer <token>` ヘッダ |

- Better Auth は Cookie がデフォルト。Mobile 向けは **bearer plugin** で `Authorization` ヘッダ認証を有効化する
- トークンの更新・失効は Better Auth が管理

### SPA でのセッション参照（SSR との違い）

旧スタック（SSR）はサーバーがレンダリング時に Cookie を読んでいたが、SPA（CSR）にその流れはない。クライアントは **httpOnly Cookie を読めない**ため、認証状態は Cookie からではなく **`GET /api/auth/session` を叩いて取得**する。

```
1. ログイン → Better Auth が httpOnly Cookie をセット（JS からは読めない）
2. 以後の API 呼び出しは `credentials: "include"` で Cookie を自動送信
3. 「ログイン中か」は AuthProvider が GET /api/auth/session を叩いて判定し、Context で配信
4. Hono の auth middleware が毎回 Cookie を再検証 → c.set("userId")
```

- クライアントは Cookie を**読まない / 読めない**（httpOnly）。認証状態の取得は必ず session エンドポイント経由
- `AuthProvider`（Context）+ React Router のルートガードは、この session 取得結果で画面を出し分ける（[state-and-hooks.md](./state-and-hooks.md) §5 / [screens.md](./screens.md) 参照）
- クライアント側の判定は UX 用。データ保護は middleware + `userId` フィルタ（サーバー）で担保する

### Cookie セキュリティ属性

| 属性 | 値 | 説明 |
|------|-----|------|
| `httpOnly` | `true` | JS からの Cookie アクセスを禁止（XSS 対策） |
| `secure` | 本番: `true` / 開発: `false` | HTTPS 接続時のみ送信 |
| `sameSite` | `lax`（クロスドメイン時は `none; secure`） | CSRF 対策 |
| `path` | `/` | サイト全体で有効 |
| `maxAge` | 30 日相当 | セッション有効期限 |

Web と API が別ドメインになる場合は `SameSite=None; Secure` + CORS の `credentials` 許可が必要（[infrastructure.md](../overview/infrastructure.md) 参照）。

---

## 4. 認可

- Hono の auth middleware で Better Auth のセッションを検証し、`userId` を `c.set("userId", ...)`
- middleware は論理削除（`deletedAt`）チェックも行い、退会済みなら 401 を返す
- `server/_logic` 内の Drizzle クエリには**必ず `userId` フィルタ**を付ける（Turso に RLS がないためアプリ層で担保）

```ts
// ✅ userId フィルタ徹底（RLS 代替）
const goal = await db.select().from(goals)
  .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
  .get();
```

認可の最重要規約は [api-routes.md](./api-routes.md) / [database.md](./database.md) を参照。

---

## 5. アカウント削除（退会）

### 退会フロー

1. 設定画面の「アカウント削除」→ `DELETE /api/settings/account`
2. `users.deletedAt` に現在日時をセット（論理削除）
3. Better Auth のセッションを破棄
4. Better Auth 経由で `session` / `account` を物理削除（Drizzle adapter 経由）
5. 関連データ（goals, tasks 等）は `users` に紐づいたまま保持

### 再登録ブロック

退会済みユーザーの再登録・ログインはブロックする。ユーザー列挙攻撃を防ぐため、退会済みであることを外部から判別できない汎用メッセージを返す。

| 操作 | エラーメッセージ |
|------|-----------------|
| ログイン | `メールアドレスまたはパスワードが正しくありません` |
| 新規登録 | `アカウントの作成に失敗しました` |
| OAuth | ログイン画面にリダイレクト（汎用エラー） |

### アクセス制御（多層防御）

| 層 | 対策 | 説明 |
|----|------|------|
| 認証層 | `session` / `account` 物理削除 | 退会後は Better Auth での認証が不可能 |
| アプリ層 | `isDeletedEmail()` | サインアップ・ログイン時に `users.deletedAt` をチェック |
| API 層 | auth middleware | セッション残存時に `deletedAt` をチェックして 401 |

> 旧スタックの「DB 層 RLS ポリシー」は Turso に RLS がないため、**アプリ層の `userId` フィルタ + middleware チェック**で代替する。

---

## 6. 旧スタックからの移行マッピング

| 旧（Supabase Auth） | 新（Better Auth） |
|---|---|
| `supabase.auth.signInWithOAuth()` | Better Auth の OAuth 開始エンドポイント |
| `exchangeCodeForSession()` | Better Auth の callback handler |
| `requireAuth()`（`src/lib/api-auth.ts`） | Hono auth middleware（`src/server/middleware/auth.ts`） |
| `ensurePublicUser()` | Better Auth の user upsert（adapter 管理） |
| `COOKIE_OPTIONS`（Supabase クライアント） | Better Auth の Cookie 設定 |
| `auth.users` / `public.users` 分離 | Better Auth 管理の user テーブル（拡張フィールドで一元化） |
| `adminClient.auth.admin.deleteUser()` | Better Auth 経由の物理削除 |
| Supabase RLS（防御層） | アプリ層 `userId` フィルタ + middleware |

---

## 関連ドキュメント

- [better-auth-setup.md](./better-auth-setup.md) — セットアップ手順・Drizzle adapter・Hono 統合
- [api-routes.md](./api-routes.md) — auth middleware・`/api/auth/*` の扱い
- [database.md](./database.md) — user/session/account テーブルと退会時の物理削除
