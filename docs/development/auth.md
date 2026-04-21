# 認証・認可

**更新日**: 2026-04-21

---

## 概要

Supabase Auth を使用した認証基盤。Google OAuth によるソーシャルログインを提供する。

---

## 認証フロー

1. ユーザーが Google ログインボタンをクリック
2. Supabase Auth が Google OAuth フローを処理
3. 認証成功後、Supabase がセッション（JWT）を発行
4. フロントエンドは `@supabase/ssr` 経由で Cookie ベースのセッション管理を行う

---

## セッション管理

| 項目 | 内容 |
|------|------|
| セッション保持 | Supabase Auth（Cookie ベース） |
| トークン更新 | Supabase SDK が自動リフレッシュ |

---

## 認可

- API Routes では `supabase.auth.getUser()` でユーザーを取得・検証する
- Prisma クエリには必ず `userId` 条件を含め、他ユーザーのデータにアクセスできないようにする
- 将来的に Supabase RLS を併用する場合は `docs/development/database.md` に追記する
