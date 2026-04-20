# Momentio ドキュメント

---

## ディレクトリ構成

```
docs/
├── README.md
├── overview/                        # プロダクト仕様 + BE/FE 共通ルール
│   ├── product-requirements.md      #   PRD（機能要件・画面一覧）
│   ├── product-strategy.md          #   プロダクト戦略
│   ├── system-architecture.md       #   システム全体設計（API・認証フロー）
│   ├── infrastructure.md            #   インフラ設計（Vercel / Cloud Run / Neon）
│   └── guidelines.md                #   開発ガイドライン（ブランチ・コミット・PR）
├── development/                     # フロントエンド開発
│   ├── frontend-architecture.md     #   Next.js App Router アーキテクチャ
│   ├── coding-standards.md          #   コーディング規約（命名・型注釈・import）
│   ├── state-and-hooks.md           #   状態管理・カスタムフック設計
│   ├── design-system.md             #   デザインシステム（カラー・トークン）
│   ├── testing.md                   #   テスト方針
│   └── screens.md                   #   画面仕様・ユーザーフロー
└── article/                         # Zenn 記事
```

### overview/ — プロダクト仕様・共通ルール

プロダクトの「何を作るか」と、バックエンド・フロントエンド共通の開発ルールを管理する。
ブランチ戦略・コミット規約・PR ルールなど、両リポジトリで共通認識が必要なものはここに置く。

### development/ — フロントエンド開発

フロントエンド固有の技術ドキュメントを管理する。
アーキテクチャ設計・画面仕様など、実装に直結するものはここに置く。

---

## 関連リポジトリ

| リポジトリ | ドキュメント |
|-----------|------------|
| [momentio-api](https://github.com/masahiro96848/momentio-api) `docs/` | バックエンド開発ガイドライン・コーディング規約 |
