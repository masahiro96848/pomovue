---
description: カスタムフック（hooks/query, hooks/mutation）を実装するときのルール
globs:
  - "src/features/**/hooks/**/*.ts"
---

# Hooks 開発ルール

@docs/development/state-and-hooks.md

## ディレクトリ構成

```
src/features/{feature}/
├── hooks/
│   ├── query/            # useGet{Resource}.ts — データ取得 + 状態管理
│   └── mutation/         # useCreate/Update/Delete{Resource}.ts
├── list/hooks/           # 一覧画面用 hooks
└── detail/hooks/         # 詳細画面用 hooks
```

## 命名規則

| ディレクトリ | ファイル | 関数 |
|---|---|---|
| hooks/query/ | useGet{Resource}.ts | useGet{Resource} |
| hooks/mutation/ | useCreate{Resource}.ts | useCreate{Resource} |
| hooks/mutation/ | useUpdate{Resource}.ts | useUpdate{Resource} |
| hooks/mutation/ | useDelete{Resource}.ts | useDelete{Resource} |

## query hook パターン

- useState + useEffect + version パターン
- cancelled フラグでメモリリーク防止
- refetch は version をインクリメント

## mutation hook パターン

- useCallback で execute 関数を返す
- エラーは呼び出し側で catch（toast 表示）
