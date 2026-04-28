---
description: API Route（src/app/api/）を実装・修正するときのルール
globs:
  - "src/app/api/**/*.ts"
---

# API Route 開発ルール

@docs/development/api-routes.md

## ディレクトリ構成

```
src/app/api/
├── goals/
│   ├── route.ts              # GET(一覧), POST(作成)
│   └── [id]/
│       └── route.ts          # GET, PATCH, DELETE
├── tasks/
│   └── [id]/
│       └── route.ts
├── pomodoros/
│   └── route.ts
├── weekly-reviews/
│   ├── route.ts
│   └── [id]/
│       └── stats/route.ts
└── insights/
    ├── route.ts
    └── streak/route.ts
```

## 必須パターン

- 認証: `createClient()` → `supabase.auth.getUser()` で認証チェック
- バリデーション: `@external/dto/` の Zod スキーマで `schema.parse(body)`
- レスポンス: `successResponse(data)` / `errorResponse(code, message)` を使用
- エラーハンドリング: try-catch で `handleApiError(error)` を返す

## ドキュメント更新

API エンドポイントを追加・変更した場合 → `docs/development/api-routes.md` を更新すること
