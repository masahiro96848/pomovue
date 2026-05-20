# Pomovue ドキュメント

---

## ディレクトリ構成

```
docs/
├── README.md
├── overview/                      # プロダクト共通仕様
│   ├── product-requirements.md    #   PRD（機能要件・画面一覧）
│   ├── system-architecture.md     #   システム全体設計
│   ├── infrastructure.md          #   インフラ設計（Vercel / Supabase）
│   └── guidelines.md              #   開発ガイドライン（ブランチ・コミット・PR）
├── development/                   # 開発ドキュメント
│   ├── architecture.md            #   Next.js フルスタックアーキテクチャ
│   ├── coding-standards.md        #   コーディング規約（命名・型注釈・import）
│   ├── database.md                #   DB 設計・Prisma・マイグレーション
│   ├── api-routes.md              #   API Routes 設計・エンドポイント一覧
│   ├── auth.md                    #   認証・認可（Supabase Auth）
│   ├── state-and-hooks.md         #   状態管理・カスタムフック設計
│   ├── design-system.md           #   デザインシステム（カラー・トークン）
│   ├── testing.md                 #   テスト方針
│   ├── screens.md                 #   画面仕様・ユーザーフロー
│   ├── pomodoro-timer.md          #   ポモドーロタイマー仕様
│   ├── ui-improvement-plan.md     #   UI 改善計画
│   ├── claude-config.md           #   .claude/ ディレクトリ設計書（完了）
│   ├── infrastructure/            #   環境構築・マイグレーション
│   │   ├── environments.md
│   │   ├── migration-guide.md
│   │   └── release-checklist.md
│   ├── pomovue-redesign.md     #   Redesign 仕様（コンセプト・強み・設計・課題）
│   ├── pomovue-redesign.html   #   Redesign 仕様（HTML ビジュアル版）
│   └── pomovue-usecase-demo.html  #   ユースケースデモ（全画面フロー）
├── marketing/                     # マーケティング
│   ├── strategy.md                #   マーケティング戦略（ターゲット・料金・KPI）
│   └── channels.md                #   集客チャネル運用計画
└── article/                       # Zenn 記事
```

### overview/ — プロダクト仕様・共通ルール

プロダクトの「何を作るか」と、開発共通のルールを管理する。
ブランチ戦略・コミット規約・PR ルールなど、チーム全体の共通認識が必要なものはここに置く。

### development/ — 開発ドキュメント

Next.js フルスタック（フロントエンド + API Routes）の技術ドキュメントを管理する。
アーキテクチャ設計・DB 設計・画面仕様など、実装に直結するものはここに置く。

### marketing/ — マーケティング

マーケティング戦略・集客チャネルの運用計画を管理する。
ターゲット設計・料金プラン・SNS 運用・コンテンツカレンダーなど。

### article/ — Zenn 記事

技術ブログ記事の原稿を管理する。
