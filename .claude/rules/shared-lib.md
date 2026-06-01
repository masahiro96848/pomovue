---
description: 共通ユーティリティ（shared/lib, shared/hooks, shared/providers）を追加・修正するときのルール
globs:
  - "src/shared/lib/**/*.ts"
  - "src/shared/hooks/**/*.ts"
  - "src/shared/providers/**/*.tsx"
---

# 共通ライブラリ開発ルール

## ディレクトリ構成

```
src/shared/
├── components/
│   ├── ui/               # Button, Input, Modal, Select 等
│   ├── layouts/          # AppLayout, Sidebar
│   └── shared/           # PageHeader, EmptyState, PageLoading
├── providers/            # AuthProvider, QueryProvider（TanStack Query）
├── hooks/                # useAuth
└── lib/                  # date.ts, utils.ts
```

## 配置基準

features 間の相互 import は禁止。
2つ以上の feature から使われる → shared/ に配置。

## テスト必須

shared/lib/ に追加した関数には必ずテストを書く（カバレッジ目標: 90%以上）。
テストファイルは同ディレクトリにコロケーション。
