# API Routes 設計

**更新日**: 2026-04-21

---

## 概要

Next.js App Router の Route Handlers（`app/api/`）でバックエンド API を構築する。

---

## ディレクトリ構成

```
src/app/api/
├── auth/              # 認証関連
├── goals/             # ゴール管理
├── tasks/             # タスク管理
├── time-entries/      # タイムエントリ
└── weekly-reviews/    # 週次レビュー
```

---

## 設計方針

1. **RESTful** — リソース単位で URL を設計する
2. **Prisma Client** を直接使用してデータアクセスする
3. **認証** — 各エンドポイントで Supabase Auth のセッション検証を行う
4. **エラーレスポンス** — 統一フォーマットで返却する

### レスポンス形式

```json
// 成功
{ "data": { ... } }

// エラー
{ "error": { "code": "NOT_FOUND", "message": "..." } }
```

---

## エンドポイント一覧

> API 実装に合わせて随時更新する。
