---
description: テストファイルを作成・修正するときのルール
globs:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "src/test/**"
---

# テスト開発ルール

@docs/development/testing.md

## テストファイル配置

ソースファイルと同じディレクトリにコロケーション。
例: `useGetGoals.ts` → `useGetGoals.test.ts`

## モック戦略

| レイヤー | モック手法 |
|---|---|
| API Route テスト | vi.mock()（Prisma, Supabase） |
| Hook テスト | msw（HTTP レイヤー） |
| コンポーネント | msw + Testing Library |

## テスト実行

```bash
npm run test       # ウォッチモード
npm run test:ci    # CI 用（1回実行）
```
