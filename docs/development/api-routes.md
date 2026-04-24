# API Routes 設計

**更新日**: 2026-04-21

---

## 概要

Next.js App Router の Route Handlers（`app/api/v1/`）でバックエンド API を構築する。

---

## ディレクトリ構成

共有ロジックは `_logic/` にコロケーションする。`_logic/` は Next.js の Private Folder でルーティング対象外。シンプルな CRUD は route.ts に直接記述し、複雑なビジネスロジックが必要な場合のみ `_logic/` に抽出する。

```
src/app/api/v1/
├── auth/
│   ├── _logic/
│   │   └── auth-service.ts    # Supabase Auth のビジネスロジック
│   ├── signup/
│   │   └── route.ts           # POST /api/v1/auth/signup
│   ├── login/
│   │   └── route.ts           # POST /api/v1/auth/login
│   └── logout/
│       └── route.ts           # POST /api/v1/auth/logout
├── goals/
│   ├── route.ts               # GET / POST
│   └── [id]/
│       └── route.ts           # PATCH / DELETE
├── settings/
│   ├── profile/
│   │   └── route.ts           # GET / PATCH
│   ├── password/
│   │   └── route.ts           # PATCH
│   └── account/
│       └── route.ts           # DELETE
├── tasks/                     # （Phase 2 で実装）
├── time-entries/              # （Phase 2 で実装）
└── weekly-reviews/            # （Phase 3 で実装）
```

---

## 設計方針

1. **RESTful** — リソース単位で URL を設計する
2. **シンプル構成** — Route Handler 内で認証・バリデーション・DB 操作を完結。複雑なロジックは `_logic/` に抽出
3. **認証** — API Route はミドルウェアでリダイレクトせず、各 Route 内で認証チェック
4. **バリデーション** — `src/schemas/` の Zod スキーマで入力検証
5. **エラーレスポンス** — `src/lib/api-response.ts` で統一フォーマット
6. **パス定数** — `src/constants/api-routes.ts` で API パスを一元管理

### リクエストの流れ

```
ブラウザ
  → Route Handler（認証チェック + Zod バリデーション + Prisma DB 操作）
  → 複雑な場合: _logic/ にロジックを抽出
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

### 設定（`/api/v1/settings`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/settings/profile` | プロフィール取得 | 必要 |
| PATCH | `/api/v1/settings/profile` | プロフィール更新 | 必要 |
| PATCH | `/api/v1/settings/password` | パスワード変更 | 必要 |
| DELETE | `/api/v1/settings/account` | アカウント削除 | 必要 |

### ゴール（`/api/v1/goals`）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/v1/goals` | ゴール一覧（`?status=` でフィルタ可） | 必要 |
| POST | `/api/v1/goals` | ゴール作成 | 必要 |
| PATCH | `/api/v1/goals/[id]` | ゴール更新 | 必要 |
| DELETE | `/api/v1/goals/[id]` | ゴール削除 | 必要 |

> 他のリソース API は実装に合わせて随時追加する。
