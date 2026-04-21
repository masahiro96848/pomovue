# API Routes 設計

**更新日**: 2026-04-21

---

## 概要

Next.js App Router の Route Handlers（`app/api/v1/`）でバックエンド API を構築する。

---

## ディレクトリ構成

各ドメインの service / repository は `_lib/` にコロケーションする。`_lib/` は Next.js の Private Folder でルーティング対象外。

```
src/app/api/v1/
├── auth/
│   ├── _lib/
│   │   └── auth-service.ts    # Supabase Auth のビジネスロジック
│   ├── signup/
│   │   └── route.ts           # POST /api/v1/auth/signup
│   ├── login/
│   │   └── route.ts           # POST /api/v1/auth/login
│   └── logout/
│       └── route.ts           # POST /api/v1/auth/logout
├── goals/
│   ├── _lib/
│   │   ├── goal-service.ts
│   │   └── goal-repository.ts
│   ├── route.ts               # GET / POST
│   └── [id]/
│       └── route.ts           # GET / PATCH / DELETE
├── tasks/                     # （同様の構成）
├── time-entries/
└── weekly-reviews/
```

---

## 設計方針

1. **RESTful** — リソース単位で URL を設計する
2. **3層構成** — Route Handler → Service → Repository（Prisma）
3. **ドメインコロケーション** — service / repository はドメインの `_lib/` に配置する
4. **認証** — API Route はミドルウェアでリダイレクトせず、各 Route 内で認証チェック
5. **バリデーション** — `src/schemas/` の Zod スキーマで入力検証
6. **エラーレスポンス** — `src/lib/api-response.ts` で統一フォーマット

### リクエストの流れ

```
ブラウザ / モバイルアプリ
  → Route Handler（認証チェック + Zod バリデーション）
    → Service（ビジネスロジック）
      → Repository（Prisma DB アクセス）
```

### レスポンス形式

```json
// 成功
{ "data": { ... } }

// エラー
{ "error": { "code": "not_found", "message": "..." } }

// バリデーションエラー
{ "error": { "code": "validation_error", "message": "...", "details": { "field": ["..."] } } }
```

---

## エンドポイント一覧

### 認証（`/api/v1/auth`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/v1/auth/signup` | 新規登録 | 不要 |
| POST | `/api/v1/auth/login` | ログイン | 不要 |
| POST | `/api/v1/auth/logout` | ログアウト | 不要 |

> 他のリソース API は実装に合わせて随時追加する。
