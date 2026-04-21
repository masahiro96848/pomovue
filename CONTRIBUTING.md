# Contributing

## コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/) に準拠する。

```
<type>: <説明>
```

| type | 用途 |
|------|------|
| `feat:` | 新機能 |
| `fix:` | バグ修正 |
| `docs:` | ドキュメントのみの変更 |
| `refactor:` | リファクタリング（機能変更なし） |
| `test:` | テストの追加・修正 |
| `chore:` | ビルド・CI・依存関係などの雑務 |
| `style:` | コードスタイルの変更（空白・フォーマット等） |
| `perf:` | パフォーマンス改善 |
| `ci:` | CI 設定の変更 |
| `build:` | ビルドシステムの変更 |

### コミット粒度

- **1 コミット = 1 つの論理的変更**
- 1 PR あたり 1〜5 コミットが目安

---

## PR サイズのルール

| 指標 | 目安 | 理由 |
|------|------|------|
| 変更ファイル数 | **10 ファイル以下** | 一覧で全体を把握できる |
| 差分行数 | **300 行以下** | 15〜30 分でレビュー可能 |
| コミット数 | **1〜5 コミット** | 流れが追いやすい |

> `package-lock.json` や自動生成ファイルは集計から除外されます。

### 超えた場合

- CI が**警告コメント**を自動投稿します（ブロックはしません）
- 可能であれば、関心事ごとに PR を分割してください

### 大きな機能の分割パターン

```
機能実装（例: フォーカスページ）:
  PR 1: Zod スキーマ + Prisma モデル + Repository 層
  PR 2: Service 層 + ユニットテスト
  PR 3: API Route + E2E テスト
  PR 4: フロントエンド UI（コンポーネント + hooks）
  PR 5: フロントエンド接続（api.ts + 画面統合）
```

### 1 PR = 1 つの関心事

```
良い例:
  PR 1: feat: FocusSession の Repository 層を実装する
  PR 2: feat: FocusSession の Service 層を実装する
  PR 3: feat: FocusSession の API Route を実装する

悪い例:
  PR 1: feat: FocusSession の API + UI + テスト全部
```

---

## ブランチ命名

```
phase{nn}/issue-{番号}-{説明}
```

例: `phase02/issue-29-pr-size-rules`
