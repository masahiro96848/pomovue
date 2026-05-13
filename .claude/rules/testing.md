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

## コミット前の検証（必須）

テストファイルを作成・修正した場合、コミット前に必ず以下を実行すること:

```bash
npm run lint:check   # CI と同じ lint チェック（prettier --check）
npm run typecheck    # 型チェック
npm run test:ci      # テスト
```

> **`npm run lint` ではなく `npm run lint:check` を使うこと。**
> `lint` は `prettier --write` で自動修正するため差異が見えない。
> `lint:check` は `prettier --check` で CI と同じチェックを行う。
