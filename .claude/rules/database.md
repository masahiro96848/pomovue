---
description: Prisma スキーマやマイグレーション、外部連携層を変更するときのルール
globs:
  - "prisma/schema.prisma"
  - "prisma/migrations/**"
  - "src/external/dto/**/*.ts"
  - "src/external/client/**/*.ts"
---

# データベース開発ルール

@docs/development/database.md

## ディレクトリ構成

```
prisma/
├── schema.prisma         # スキーマ定義
└── migrations/           # マイグレーションファイル

src/external/
├── dto/                  # Zod スキーマ + 入出力型
├── client/               # Prisma, Supabase クライアント
└── handler/              # auth.server.ts
```

## マイグレーション手順

1. `prisma/schema.prisma` を編集
2. `npm run migrate:dev -- --name {説明} --create-only` で SQL のみ生成
3. 生成された `migration.sql` の内容を確認（破壊的変更がないか等）
4. `npm run migrate:dev` でローカル DB に適用
5. `docs/development/database.md` を更新

## 命名規則

- テーブル名: PascalCase（Prisma のモデル名）
- カラム名: camelCase（Prisma の規約）
- 外部キー: {関連モデル名}Id

## DTO との連携

スキーマ変更時は `src/external/dto/` の Zod スキーマも更新すること
