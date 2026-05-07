---
description: フロントエンドコンポーネントを実装・修正するときのルール
globs:
  - "src/features/**/components/**/*.tsx"
  - "src/features/**/components/**/*.ts"
  - "src/shared/components/ui/**/*.tsx"
  - "src/shared/components/layouts/**/*.tsx"
  - "src/shared/components/shared/**/*.tsx"
---

# フロントエンド開発ルール

@docs/development/coding-standards.md
@docs/development/design-system.md

## ディレクトリ構成

```
src/features/{feature}/
├── components/
│   ├── server/           # RSC テンプレート（XxxPageTemplate）
│   ├── client/           # Container/Presenter パターン
│   │   ├── XxxContainer.tsx
│   │   └── XxxPresenter.tsx
│   └── ui/               # Presenter の部品パーツ（ドメインごとにサブディレクトリ）
│       ├── {domain}/     # 機能ドメイン単位で分割
│       │   ├── PartA.tsx
│       │   └── PartB.tsx
│       └── {domain2}/
│           └── PartC.tsx
├── list/
│   └── components/       # 一覧画面用
└── detail/
    └── components/       # 詳細画面用
        ├── client/
        └── ui/           # ドメインごとにサブディレクトリ分割
            ├── goal/
            ├── milestone/
            └── task/

src/shared/components/
├── ui/                   # Button, Input, Modal, Select 等
├── layouts/              # AppLayout, Sidebar
└── shared/               # PageHeader, EmptyState, PageLoading
```

## アーキテクチャ

- Container/Presenter パターンで分離
  - Container: hooks 呼び出し + 状態管理
  - Presenter: props → JSX（useState/useEffect 禁止）
- RSC テンプレート: `page.tsx` は `XxxPageTemplate` を呼ぶだけ

## Next.js 16 の注意

node_modules/next/dist/docs/ のガイドを参照すること。
従来の API と異なる場合がある。

## ドキュメント更新

画面仕様を変更した場合 → `docs/development/screens.md` を更新すること
