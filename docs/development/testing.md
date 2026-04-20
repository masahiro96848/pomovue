# テスト設計

**更新日**: 2026-04-03

---

## 1. テスト方針

### 目的

- **リグレッション防止**: リファクタリングや機能追加で既存の動作が壊れていないことを保証する
- **ロジックの仕様書化**: テストコードが「何をするべきか」の仕様書になる
- **安全なリファクタリング**: テストがあることで、実装の移動・変更に自信を持てる

### 実務上の原則

- **テストを書くことが目的ではない。動作保証が目的。** 書くコストが保証価値を超えるなら書かない
- **ロジックのないコードはテスト不要**。`export const Foo = () => <div>text</div>` のような表示専用コンポーネントは対象外
- **ユーザーが触る動作を優先**。内部実装（変数名・状態の持ち方）ではなく、外から見た振る舞いをテストする
- **テストが壊れやすいなら設計を見直す**。頻繁に変更が必要なテストはテスト対象の責務が大きすぎるサイン

---

## 2. テスト対象と優先度

### カバレッジ方針

| 領域 | 優先度 | カバレッジ目標 | 理由 |
|------|--------|--------------|------|
| `lib/` ユーティリティ関数 | **最高** | **90%以上** | 純粋関数で書きやすく全体に影響する |
| `components/pages/*/hooks/` ページ専用フック | **高** | **80%以上** | APIとUIの橋渡しでバグが出やすい |
| `components/pages/*/ui/` フォーム・インタラクション | **高** | **70%以上** | ユーザー操作の中心 |
| `components/shared/` の共有コンポーネント | **中** | **60%以上** | 複数ページに影響するため |
| `components/pages/*/template.tsx` | **中** | **50%以上** | ローディング・エラー分岐の確認 |
| `models/` ドメインロジック・定数 | **中** | **60%以上** | ラベル・設定の正確性 |
| 表示専用UIコンポーネント（atoms/） | **低** | 任意 | ロジックがなく目視確認で十分 |
| `routes/` | **対象外** | - | ラッパーのみで実質ロジックなし |

### 何をテストしないか

- **スナップショットテスト**: UIの見た目変更で大量に壊れる。メンテコストが高すぎる
- **外部ライブラリの動作**: shadcn/ui・React Router・react-hook-form が正しく動くかは確認不要
- **型の確認**: TypeScript が保証するため、型のテストは書かない
- **E2Eテスト**: 現フェーズでは対象外。将来的に Playwright で対応予定

---

## 3. ライブラリ

### 採用ライブラリ

| ライブラリ | バージョン | 役割 |
|-----------|-----------|------|
| **Vitest** | `^3` | テストランナー。Vite と統合されており設定が最小限 |
| **@testing-library/react** | `^16` | コンポーネント・フックのレンダリング。`render` / `renderHook` / `waitFor` を提供 |
| **@testing-library/user-event** | `^14` | キーボード入力・クリックなどユーザー操作のシミュレーション |
| **@testing-library/jest-dom** | `^6` | `toBeInTheDocument()` などの DOM アサーションを追加 |
| **msw（Mock Service Worker）** | `^2` | API モック。実際の fetch をインターセプトして偽レスポンスを返す |

### ライブラリ選定の理由

**msw を使う理由**
`vi.mock` で API 関数をモックすると実装に依存したテストになる（実装を変えるとテストも壊れる）。msw は HTTP レイヤーで傍受するため、API 関数を自由にリファクタリングしてもテストが壊れない。

**@testing-library を使う理由**
`getByRole` / `getByText` などのセレクターはユーザーが実際に見る内容で要素を探す。クラス名や内部 DOM 構造ではなく、アクセシビリティ属性で検索するため、スタイルのリファクタリングでテストが壊れにくい。

---

## 4. ディレクトリ構成

テストファイルはすべて `app/test/` 配下に集約する。ソースファイルと同じディレクトリには置かない。

```
app/test/
├── setup.ts                        # グローバルセットアップ（jest-dom / msw ライフサイクル）
│
├── mock/                           # msw の設定
│   ├── handlers.ts                 # 全テスト共通のグローバルハンドラー
│   └── server.ts                   # msw サーバーインスタンス
│
├── fixture/                        # 型付きダミーデータ（ドメイン別）
│   ├── index.ts                    # 全フィクスチャの re-export
│   ├── tasks.ts                    # Goal / Task のダミーデータ
│   ├── home.ts                     # Home API レスポンスのダミーデータ
│   ├── inbox.ts                    # InboxTask のダミーデータ
│   ├── summary.ts                  # Summary のダミーデータ
│   └── weekly-reviews.ts           # WeeklyReview のダミーデータ
│
├── utils/                          # 共通テストユーティリティ
│   └── index.ts                    # render ラッパー・日付固定ヘルパー等
│
├── lib/                            # lib/ の純粋関数テスト
│   └── date.test.ts
│
├── hooks/                          # カスタムフックのテスト（pages 移行後の配置に対応）
│   ├── home/
│   │   ├── useFetchHomeTasks.test.ts
│   │   └── useFetchTask.test.ts
│   ├── task-inbox/
│   │   ├── useFetchInboxTasks.test.ts
│   │   └── useCreateInboxTask.test.ts
│   ├── summary/
│   │   └── useFetchStats.test.ts
│   ├── weekly-review-detail/
│   │   ├── useFetchWeeklyReview.test.ts
│   │   └── useUpdateWeeklyReview.test.ts
│   └── auth/
│       ├── useLogin.test.ts
│       └── useSignup.test.ts
│
└── components/                     # コンポーネントのテスト
    ├── home/
    │   ├── HomeHeader.test.tsx
    │   └── HomeTaskRow.test.tsx
    ├── task-inbox/
    │   └── TaskMenu.test.tsx
    └── login/
        └── LoginForm.test.tsx
```

### テストファイルの命名規則

| 種別 | 命名 | 例 |
|------|------|----|
| フックのテスト | `use{Name}.test.ts` | `useFetchHomeTasks.test.ts` |
| コンポーネントのテスト | `{ComponentName}.test.tsx` | `HomeHeader.test.tsx` |
| ユーティリティのテスト | `{name}.test.ts` | `date.test.ts` |

---

## 5. テストの書き方

### 基本パターン

```ts
describe("useFetchHome", () => {
  // 正常系：期待する動作
  it("ホームデータを取得してタスク一覧を返す", async () => { ... });

  // 異常系：エラーになったとき
  it("API エラー時に error メッセージをセットする", async () => { ... });

  // 操作系：副作用を伴う動作
  it("refresh() を呼ぶと再取得する", async () => { ... });
});
```

### describe / it の命名規則

```ts
// describe: テスト対象の関数名・コンポーネント名（そのまま）
describe("useFetchHome", () => {

  // it: 「〜すると〜になる」「〜のとき〜を返す」形式で日本語で書く
  it("初回マウント時に isLoading が true になる", () => { ... });
  it("取得成功時に tasks が返る", async () => { ... });
  it("API エラー時に error が設定される", async () => { ... });
});
```

### コメントの書き方

テストには `/** */` 形式の JSDoc コメントを使う。`//` の一行コメントより情報を残しやすく、後から見返したときにテストの意図が伝わりやすい。

```ts
describe("useCreateInboxTask", () => {
  /**
   * 正常系：タスク作成が成功するケース
   * - create() を呼ぶと isCreating が true になり、完了後に false に戻る
   * - 作成後に onSuccess コールバックが呼ばれる
   */
  it("タスクを作成すると isCreating が true → false に変化する", async () => { ... });

  /**
   * 異常系：API が 500 エラーを返すケース
   * - isCreating が false に戻ること
   * - エラーメッセージがセットされること
   */
  it("API エラー時に isCreating が false に戻る", async () => { ... });
});
```

コメントに書くべき内容：

- **何をテストしているか**（正常系 / 異常系 / 境界値 など）
- **前提条件**（どんな状態・入力でテストするか）
- **期待する結果**（何が変わるか・何が呼ばれるか）

`it` の文言だけでは伝えにくい「なぜこのケースを確認しているか」をコメントで補足すると、後からテストを読む人（自分も含む）がコードを追わずに意図を把握できる。

### フックのテストパターン（msw + renderHook）

```ts
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mock/server";
import { useFetchInboxTasks } from "@/components/pages/TaskInbox/list/hooks/useFetchInboxTasks";

describe("useFetchInboxTasks", () => {
  /**
   * 正常系：API が正常にレスポンスを返すケース
   * - マウント直後は isLoading が true になること
   * - データ取得後に tasks が返ること
   */
  it("タスク一覧を取得する", async () => {
    server.use(
      http.get("/api/v1/inbox", () =>
        HttpResponse.json({ tasks: [{ id: 1, title: "タスク", priority: null, status: "todo" }] }),
      ),
    );

    const { result } = renderHook(() => useFetchInboxTasks());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.tasks).toHaveLength(1);
    expect(result.current.tasks[0].title).toBe("タスク");
  });

  /**
   * 異常系：API がネットワークエラーを返すケース
   * - isLoading が false に戻ること
   * - error にメッセージがセットされること
   */
  it("API エラー時に error をセットする", async () => {
    server.use(http.get("/api/v1/inbox", () => HttpResponse.error()));

    const { result } = renderHook(() => useFetchInboxTasks());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("データの取得に失敗しました");
  });
});
```

### useNavigate を使うフックのテストパターン

```ts
// useNavigate を内部で使うフックは MemoryRouter でラップする必要がある
import { MemoryRouter } from "react-router";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MemoryRouter>{children}</MemoryRouter>
);

const { result } = renderHook(() => useSomeHookWithNavigate(), { wrapper });
```

### コンポーネントのテストパターン

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@/test/utils";
import userEvent from "@testing-library/user-event";
import { HomeHeader } from "@/components/pages/Home/list/ui/HomeHeader";

describe("HomeHeader", () => {
  const defaultProps = {
    date: "2024-04-15",
    summary: { total: 5, done: 2, overdue: 0 },
  };

  /**
   * 正常系：summary が渡されたとき
   * - 完了数 / 総数が画面に表示されること
   */
  it("完了数と総数が表示される", () => {
    render(<HomeHeader {...defaultProps} />);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("/ 5")).toBeInTheDocument();
  });

  /**
   * 境界値：overdue > 0 のとき
   * - 期限切れバッジを表示すること
   */
  it("overdue > 0 のとき期限切れバッジを表示する", () => {
    render(<HomeHeader {...defaultProps} summary={{ total: 5, done: 2, overdue: 3 }} />);
    expect(screen.getByText("期限切れ 3")).toBeInTheDocument();
  });
});
```

### アサーションの指針

```ts
// ✅ 具体的な値で確認
expect(result.current.tasks).toHaveLength(2);
expect(result.current.error).toBe("データの取得に失敗しました");

// ✅ DOM の存在確認
expect(screen.getByText("ログイン")).toBeInTheDocument();
expect(screen.queryByText("エラー")).not.toBeInTheDocument();

// ✅ 関数が呼ばれたか確認
expect(onComplete).toHaveBeenCalledWith(1);
expect(onComplete).toHaveBeenCalledTimes(1);

// ❌ スナップショットは使わない
expect(component).toMatchSnapshot();

// ❌ 実装の内部状態を直接確認しない
expect(result.current.setState).toBeCalled(); // ← これはNG
```

---

## 6. フィクスチャの管理

テスト用のダミーデータは `app/test/fixture/` で一元管理する。テストファイル内にインラインで書かない。

```ts
// app/test/fixture/inbox.ts
// MSW に渡す API レスポンス（スネークケース）と、
// フックが返す変換後のデータ（キャメルケース）を両方定義する

// API レスポンス形式（MSW のハンドラーで使う）
export const mockInboxApiResponse = {
  tasks: [
    { id: 1, title: "買い物に行く", priority: "high", status: "todo" },
    { id: 2, title: "メールを確認する", priority: null, status: "todo" },
  ],
};

// アプリ側の型形式（renderHook の結果検証で使う）
export const mockInboxTasks = [
  { id: 1, title: "買い物に行く", priority: "high" as const, status: "todo" as const },
  { id: 2, title: "メールを確認する", priority: null, status: "todo" as const },
];
```

```ts
// app/test/fixture/index.ts で re-export してまとめて管理
export { mockInboxApiResponse, mockInboxTasks } from "./inbox";
export { mockHomeApiResponse } from "./home";
// ...
```

---

## 7. msw グローバルハンドラーの使い方

`app/test/mock/handlers.ts` には **全テストで共通して使うモック**だけを置く。
ほとんどのモックはテストごとに `server.use()` で上書きする。

```ts
// handlers.ts の使い方の指針

// ✅ グローバルハンドラーに書くもの
// → 認証 API（全テストで必ず呼ばれる /api/v1/me など）
export const handlers = [
  http.get("/api/v1/me", () => HttpResponse.json({ user: { id: 1, name: "テストユーザー" } })),
];

// ✅ 各テストで server.use() で上書きするもの
// → ドメイン固有の API（テストごとにレスポンスを変えたい）
server.use(
  http.get("/api/v1/inbox", () => HttpResponse.json(mockInboxApiResponse)),
);
```

---

## 8. 運用ルール

### テストを書くタイミング

| シナリオ | テストを書くか |
|----------|--------------|
| 新しいフックを追加する | **必ず書く**（正常系・異常系） |
| 既存フックをリファクタリングする | **書いてから移動する**（安全網として） |
| フォーム・インタラクションのある UI を追加する | **書く**（送信・バリデーション確認） |
| 表示専用コンポーネントを追加する | **任意**（条件分岐があれば書く） |
| スタイルの変更のみ | **書かない** |
| `routes/` のラッパーを追加する | **書かない** |

### PR とテストの関係

- ロジックの追加・変更を含む PR には対応するテストを含める
- テストがない PR はレビューで指摘する
- UI のみの変更（スタイル・テキスト修正）はテスト不要

### CI での扱い

```bash
# CI で実行するコマンド（GitHub Actions 想定）
npm run test        # 全テスト実行
npm run coverage    # カバレッジレポート生成
```

カバレッジが目標を下回っても **CI を落とさない**（現時点）。
カバレッジは参考指標として使い、テスト追加を促す議論のきっかけにする。

> **理由**: カバレッジ必達にすると「数字を埋めるだけのテスト」が増える。
> まず質の高いテストを書く文化を作ってから、閾値を設定する。

---

## 9. テスト実行コマンド

```bash
# 全テスト実行
docker compose exec frontend npm run test

# ウォッチモード（ファイル変更時に自動再実行）
docker compose exec frontend npm run test:watch

# カバレッジレポート生成
docker compose exec frontend npm run coverage

# 特定ファイルのみ実行
docker compose exec frontend npm run test -- useFetchHome
```

---

## 10. 今後の拡張予定

| フェーズ | 内容 |
|----------|------|
| **現在** | フック・ユーティリティ・インタラクションの重要テスト |
| **次フェーズ** | CI カバレッジ閾値の設定（lib: 90% / hooks: 80%） |
| **将来** | Playwright による E2E テスト（ログイン・重要ユーザーフロー） |
