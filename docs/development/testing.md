# テスト設計

**更新日**: 2026-05-31
**対象スタック**: Vitest + Hono Test + MSW + Testing Library / Valibot + Drizzle + Better Auth

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでのテスト方針を定義する。**テストの基本方針（コロケーション・msw 優先・ユーザー視点・「動作保証が目的」）は旧スタックから維持**し、レイヤーごとのツールだけを新スタックに合わせる。

| レイヤー | 旧スタック | 新スタック |
|---|---|---|
| API テスト | Next.js Route Handler を直接 import | **Hono Test**（`app.request()`） |
| バリデーション | Zod `schema.safeParse()` | **Valibot** `v.safeParse(schema, input)` |
| DB | `vi.mock("@external/client/db/prisma")` | **Drizzle**（ロジックは DB 注入で分離 / 統合は libSQL `:memory:`） |
| 認証 | Supabase `getUser` をモック | **Better Auth** セッションをモック（auth middleware を差し替え） |
| API クライアント | 手書き fetch ラッパー | **openapi-fetch**（MSW で HTTP モック） |

ランナー（Vitest）・コンポーネント / フックの MSW モック・テストファイルのコロケーション方針は変わらない。

---

## 1. テスト方針

### 目的

- **リグレッション防止**: リファクタリングや機能追加で既存の動作が壊れていないことを保証する
- **ロジックの仕様書化**: テストコードが「何をするべきか」の仕様書になる
- **安全なリファクタリング**: テストがあることで、実装の移動・変更に自信を持てる

### 実務上の原則

- **テストを書くことが目的ではない。動作保証が目的。** 書くコストが保証価値を超えるなら書かない
- **ロジックのないコードはテスト不要**。表示専用コンポーネントは対象外
- **ユーザーが触る動作を優先**。内部実装ではなく、外から見た振る舞いをテストする
- **テストが壊れやすいなら設計を見直す**。頻繁に変更が必要なテストはテスト対象の責務が大きすぎるサイン

---

## 2. テスト対象と優先度

### レイヤー別テスト戦略

| レイヤー | テスト種別 | ツール | 優先度 |
|---------|-----------|-------|--------|
| `shared/lib/` ユーティリティ | ユニットテスト | Vitest | **最高** |
| `external/dto/`（Valibot スキーマ） | ユニットテスト | Vitest + Valibot | **最高** |
| `src/server/_logic/` ビジネスロジック | ユニットテスト（Drizzle を注入） | Vitest | **高** |
| `src/server/routes/` Hono ルート | 統合テスト | **Hono Test**（`app.request()`） | **高** |
| `components/pages/.../{op}/api/`（openapi-fetch ラッパー） | ユニットテスト（MSW で API モック） | Vitest + MSW | **高** |
| `components/pages/.../{op}/hooks/` フック | ユニットテスト（MSW で API モック） | Vitest + MSW + Testing Library | **高** |
| `components/pages/.../{op}/presenter.tsx` | コンポーネントテスト | Testing Library + user-event | **中** |
| `shared/components/` 共通コンポーネント | コンポーネントテスト | Testing Library | **中** |
| 表示専用 Presenter | 任意 | - | **低** |

### カバレッジ目標

| 領域 | カバレッジ目標 | 理由 |
|------|--------------|------|
| `shared/lib/` | **90%以上** | 純粋関数で書きやすく全体に影響する |
| `external/dto/` | **90%以上** | バリデーションの正確性は重要 |
| `src/server/_logic/` | **80%以上** | API Route から切り出したロジックの中心 |
| `components/pages/.../{op}/hooks/` | **80%以上** | API と UI の橋渡しでバグが出やすい |
| `components/pages/.../{op}/presenter.tsx` | **60%以上** | フォーム・インタラクションの確認 |
| `shared/components/` | **50%以上** | 条件分岐がある共有コンポーネント |

### 何をテストしないか

- **スナップショットテスト**: UI の見た目変更で大量に壊れる
- **外部ライブラリの動作**: shadcn/ui・Hono・React Router・Drizzle が正しく動くかは確認不要
- **型の確認**: TypeScript が保証する
- **E2E テスト**: 現フェーズでは対象外。将来的に Playwright で対応予定

---

## 3. ライブラリ

| ライブラリ | バージョン | 役割 |
|-----------|-----------|------|
| **Vitest** | `^4` | テストランナー |
| **@testing-library/react** | `^16` | コンポーネント・フックのレンダリング |
| **@testing-library/user-event** | `^14` | ユーザー操作のシミュレーション |
| **@testing-library/jest-dom** | `^6` | DOM アサーション |
| **msw** | `^2` | API モック（HTTP レイヤーで傍受） |

### ライブラリ選定の理由

**msw を使う理由**
`vi.mock` で API 関数をモックすると実装に依存したテストになる。msw は HTTP レイヤーで傍受するため、API 関数をリファクタリングしてもテストが壊れない。

**@testing-library を使う理由**
`getByRole` / `getByText` などのセレクターはユーザーが実際に見る内容で要素を探す。スタイルのリファクタリングでテストが壊れにくい。

**Hono Test を使う理由**
Hono は `app.request(path, init, env)` で Worker を起動せずにルートを直接実行できる。実際のミドルウェア（認証・Valibot バリデーション）を通したリクエスト → レスポンスを検証できるため、API の統合テストに使う（別ライブラリ不要、Hono に同梱）。

**Valibot のテスト形式**
バリデーションは `v.safeParse(schema, input)` の戻り値（`success` / `output` / `issues`）を検証する。Zod のメソッド形式（`schema.safeParse()`）ではなく **関数形式**である点に注意する。

---

## 4. ディレクトリ構成

テストファイルはソースファイルと同じディレクトリにコロケーションする。`src/test/` にはグローバルセットアップとユーティリティのみ配置する。

```
src/
├── test/
│   ├── setup.ts                    # グローバルセットアップ（jest-dom / msw ライフサイクル）
│   ├── mock/
│   │   ├── handlers.ts             # msw グローバルハンドラー
│   │   └── server.ts               # msw サーバーインスタンス
│   ├── fixture/                    # 型付きダミーデータ
│   │   └── index.ts
│   └── utils/                      # 共通テストユーティリティ
│       ├── mock-auth.ts            # 認証モックヘルパー
│       └── create-request.ts       # API テスト用リクエストファクトリ
│
├── shared/lib/
│   ├── utils.ts
│   └── utils.test.ts               # ← コロケーション
│
├── external/dto/
│   └── goal/
│       ├── goal.dto.ts
│       └── goal.dto.test.ts         # ← コロケーション
│
├── server/
│   ├── routes/
│   │   ├── goals.ts
│   │   └── goals.test.ts           # ← Hono Test（app.request）でコロケーション
│   └── _logic/
│       └── tasks/
│           ├── build-task-filters.ts
│           └── build-task-filters.test.ts  # ← Drizzle を注入してテスト
│
└── components/pages/
    └── goals/
        └── list/
            ├── index.tsx                            # ← Container（hooks を呼ぶ）
            ├── template.tsx                         # ← Layout（React.memo）
            └── components/
                ├── list/                            # ← 一覧操作
                │   ├── api/
                │   │   ├── goals.ts                 # ← openapi-fetch ラッパー
                │   │   └── goals.test.ts            # ← コロケーション。MSW で HTTP モック
                │   ├── hooks/
                │   │   ├── useGetGoals.ts           # ← useQuery で薄くラップ（テスト不要）
                │   │   └── useGetGoals.test.ts      # ← 必要なら（薄ラッパー）
                │   ├── presenter.tsx
                │   └── presenter.test.tsx           # ← コロケーション
                └── create/                          # ← 作成操作
                    └── hooks/
                        ├── useTaskMutations.ts      # ← 複雑 mutation（state 持つ）
                        └── useTaskMutations.test.ts # ← 状態遷移をテスト
```

### `_logic/` ディレクトリの役割

Hono ルート（`routes/{resource}.ts`）から **テスト可能なロジックを切り出す場所**。配置先は `src/server/_logic/{domain}/`（HTTP 層と物理的に分離）。

| 置く対象 | 例 |
|---------|-----|
| データ変換・整形 | API レスポンスの加工、フィルタ条件の構築 |
| DB 集計 | Drizzle の `groupBy` / `sql` を使う集計関数、複合クエリ |
| 外部サービスの操作 | Better Auth / FCM の呼び出しをまとめた関数 |
| 複雑な条件分岐 | 権限チェック、ステータス遷移の判定 |

**作らないケース**: ルートが「認証 → Valibot 検証 → Drizzle CRUD → レスポンス」だけで完結する場合は `_logic/` 不要。

**設計ルール**:
- 関数は **第 1 引数で Drizzle インスタンス（`db`）を受け取る**（`import { db }` ではなく注入）。これによりテストで `:memory:` DB やフェイクを差し込める
- HTTP 層に依存しない（Hono の `Context` / `Request` / `Response` を引数や戻り値に含めない）
- 戻り値は API レスポンス用の整形済みオブジェクト or 未加工のドメインオブジェクト

### テストファイルの命名規則

| 種別 | 命名 | 例 |
|------|------|----|
| ユニットテスト | `{name}.test.ts` | `utils.test.ts` |
| **API ラッパーのテスト** | `{resource}.test.ts`（`api/` 配下） | `components/pages/goals/list/components/list/api/goals.test.ts` |
| query hook のテスト（任意） | `useGet{Name}.test.ts` | `useGetGoals.test.ts` |
| 複雑 mutation hook のテスト | `use{Domain}Mutations.test.ts` | `useTaskMutations.test.ts` |
| presenter のテスト | `presenter.test.tsx`（操作配下にコロケーション） | `components/pages/goals/list/components/list/presenter.test.tsx` |
| Hono ルートのテスト | `{resource}.test.ts` | `server/routes/goals.test.ts` |
| Valibot スキーマのテスト | `{domain}.dto.test.ts` | `goal.dto.test.ts` |
| UI コンポーネントのテスト | `{Name}.test.tsx` | `InterruptionModal.test.tsx` |

---

## 5. テストの書き方

### 基本パターン

```ts
describe("createTaskSchema", () => {
  // 正常系
  it("正常な入力を受け付ける", () => { ... });

  // 異常系
  it("タイトルが空の場合にエラーを返す", () => { ... });

  // 境界値
  it("タイトルが200文字の場合に正常に受け付ける", () => { ... });
});
```

### describe / it の命名規則

```ts
// describe: テスト対象のスキーマ名・関数名・コンポーネント名
describe("createTaskSchema", () => {
  // it: 「〜すると〜になる」「〜のとき〜を返す」形式（日本語）
  it("正常な入力を受け付ける", () => { ... });
  it("タイトルが空の場合にエラーを返す", () => { ... });
});
```

### レイヤー別テストパターン

#### スキーマ（Valibot バリデーション）

Valibot は関数形式。`v.safeParse(Schema, input)` の戻り値（`success` / `output`）を検証する。

```ts
import * as v from "valibot";
import { createTaskSchema } from "@external/dto/task/task.dto";

const validInput = {
  goalId: "550e8400-e29b-41d4-a716-446655440000",
  title: "テストタスク",
};

describe("createTaskSchema", () => {
  it("正常な入力を受け付ける", () => {
    const result = v.safeParse(createTaskSchema, validInput);
    expect(result.success).toBe(true);
  });

  it("タイトルが空の場合にエラーを返す", () => {
    const result = v.safeParse(createTaskSchema, { ...validInput, title: "" });
    expect(result.success).toBe(false);
  });

  it("タイトルが200文字の場合に正常に受け付ける", () => {
    const result = v.safeParse(createTaskSchema, { ...validInput, title: "あ".repeat(200) });
    expect(result.success).toBe(true);
  });

  it("タイトルが201文字の場合にエラーを返す", () => {
    const result = v.safeParse(createTaskSchema, { ...validInput, title: "あ".repeat(201) });
    expect(result.success).toBe(false);
  });
});
```

#### スキーマ（フィールド間依存のバリデーション）

フィールド間の依存（`v.forward(v.check(...))` 等）は壊れやすいため、必ずテストする。

```ts
import * as v from "valibot";
import { signupFormSchema } from "@external/dto/auth/auth.dto";

const validInput = {
  email: "test@example.com",
  password: "password123",
  passwordConfirmation: "password123",
};

describe("signupFormSchema", () => {
  it("正常な入力を受け付ける", () => {
    const result = v.safeParse(signupFormSchema, validInput);
    expect(result.success).toBe(true);
  });

  it("パスワードと確認が不一致の場合にエラーを返す", () => {
    const result = v.safeParse(signupFormSchema, {
      ...validInput,
      passwordConfirmation: "different",
    });
    expect(result.success).toBe(false);
  });
});
```

#### ユーティリティ（純粋関数）

```ts
import { cn } from "@shared/lib/utils";

describe("cn", () => {
  it("クラス名を結合する", () => {
    expect(cn("text-sm", "font-bold")).toBe("text-sm font-bold");
  });

  it("Tailwind の競合クラスをマージする", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("falsy な値を無視する", () => {
    expect(cn("text-sm", false && "hidden", null, undefined)).toBe("text-sm");
  });
});
```

#### lib（AppError クラス）

```ts
import { AppError } from "@lib/errors";

describe("AppError", () => {
  it("code から適切な HTTP ステータスを設定する", () => {
    const error = new AppError("not_found", "見つかりません");
    expect(error.status).toBe(404);
    expect(error.code).toBe("not_found");
    expect(error.message).toBe("見つかりません");
  });

  it("status を明示的に上書きできる", () => {
    const error = new AppError("bad_request", "エラー", 418);
    expect(error.status).toBe(418);
  });
});
```

#### Hono ルート（統合テスト）

Hono は `app.request(path, init, env)` でルートを Worker 起動なしに実行できる。認証ミドルウェア・Valibot バリデーションを通した上で `Response` を検証する。**msw ではなく、Better Auth セッションを `vi.mock()` で差し替える**（サーバーサイドで直接実行するため）。

```ts
import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";
import goals from "./goals";

import type { AppEnv } from "../types";

// Better Auth セッションをモック（auth middleware が参照する getSession を差し替え）
vi.mock("../better-auth", () => ({
  createAuth: () => ({
    api: {
      getSession: vi.fn().mockResolvedValue({
        user: { id: "user-1", deletedAt: null },
        session: { id: "session-1" },
      }),
    },
  }),
}));

// テスト用に userId を注入したアプリを組み立てる
const buildApp = () => {
  const app = new Hono<AppEnv>();
  app.use("*", async (c, next) => {
    c.set("userId", "user-1");
    await next();
  });
  app.route("/api/goals", goals);
  return app;
};

describe("GET /api/goals", () => {
  it("認証済みユーザーのゴール一覧を返す", async () => {
    const res = await buildApp().request("/api/goals");
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(Array.isArray(json.data)).toBe(true);
  });

  it("バリデーションエラーの場合 422 を返す", async () => {
    const res = await buildApp().request("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "" }), // 必須項目が空
    });
    expect(res.status).toBe(422);
  });
});
```

> **DB の扱い**: `_logic/` のロジックは Drizzle インスタンスを **引数注入**してユニットテストする。ルートの統合テストで実 DB に近い挙動を見たい場合は、libSQL の **インメモリ（`createClient({ url: ":memory:" })`）** に migration を適用して使うと、モックなしで CRUD を検証できる。

**テストケースの基本パターン（Hono ルート）:**

| パターン | ステータス | 例 |
|---------|----------|-----|
| 正常系 | 200 / 201 | 認証済み + 有効なデータ |
| 未認証 | 401 | `getSession` が null / 退会済み（`deletedAt`） |
| バリデーションエラー | 422 | Valibot の検証失敗 |
| Not Found | 404 | DB にレコードが存在しない |
| ビジネスロジックエラー | 400 | パスワード不一致など |

#### フック（MSW + renderHook）

TanStack Query のフックは `QueryClientProvider` でラップして `renderHook` する。HTTP は MSW で傍受する（openapi-fetch のリクエストもそのまま MSW に乗る）。

```tsx
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mock/server";

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe("useGetGoals", () => {
  it("ゴール一覧を取得する", async () => {
    server.use(
      http.get("/api/goals", () => HttpResponse.json({ data: [{ id: "1", name: "英語" }] })),
    );

    const { result } = renderHook(() => useGetGoals(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });
});
```

### アサーションリファレンス

```ts
// 等価性
expect(value).toBe(5);                    // 厳密等価（===）プリミティブ向き
expect(obj).toEqual({ a: 1 });            // 深い等価性。オブジェクト・配列向き

// 真偽値
expect(value).toBeTruthy();
expect(value).toBeFalsy();
expect(value).toBeNull();
expect(value).toBeUndefined();

// 数値
expect(n).toBeGreaterThan(10);
expect(n).toBeLessThanOrEqual(5);

// 配列・文字列
expect(arr).toContain("item");
expect(arr).toHaveLength(3);
expect(str).toMatch(/pattern/);

// 例外
expect(() => fn()).toThrow();
expect(() => fn()).toThrow("Error message");

// DOM（@testing-library/jest-dom）
expect(screen.getByText("ログイン")).toBeInTheDocument();
expect(screen.queryByText("エラー")).not.toBeInTheDocument();
```

**使い分けの基準:**
- プリミティブ値 → `toBe()`
- オブジェクト・配列の中身を比較 → `toEqual()`
- Zod の safeParse 結果 → `expect(result.success).toBe(true)` / `toBe(false)`
- エラーが投げられるか → `toThrow()`

```ts
// NG: スナップショットは使わない
// NG: 実装の内部状態を直接確認しない
```

### テストのフィルタリング

開発中に特定のテストだけ実行したいとき:

```ts
// このテストだけ実行
it.only("デバッグ中のテスト", () => { ... });

// テストを一時的にスキップ
it.skip("後で修正する", () => { ... });

// describe でも使用可能
describe.only("このグループだけ実行", () => { ... });
describe.skip("一時的にスキップ", () => { ... });
```

**注意: `it.only` / `describe.only` をコミットしない。** PR レビューで見落とすと他のテストが実行されなくなる。

---

## 6. モッキング

### 使い分け

| 手法 | 用途 | 本プロジェクトでの使用場面 |
|------|------|------------------------|
| `vi.fn()` | 単一関数のモック | `_logic/` の依存関数をモック |
| `vi.spyOn()` | 既存関数を監視（元の実装は動く） | 関数の呼び出し回数・引数を確認したいとき |
| `vi.mock()` | モジュール全体を差し替え | **原則使わない**（実装依存になる） |
| **msw** | HTTP レイヤーでの API モック | フック・コンポーネントテスト |

### vi.fn() — 関数モック

```ts
const mockFn = vi.fn();

mockFn("hello");
mockFn("world");

expect(mockFn).toHaveBeenCalledTimes(2);
expect(mockFn).toHaveBeenNthCalledWith(1, "hello");

// 戻り値の設定
const mockGet = vi.fn().mockReturnValue("mocked");
const mockFetch = vi.fn().mockResolvedValue({ data: "ok" });
```

### vi.spyOn() — 関数の監視

元の関数を実行しつつ、呼び出しを記録する。

```ts
import * as utils from "@lib/utils";

const spy = vi.spyOn(utils, "cn");

cn("text-sm", "font-bold");

expect(spy).toHaveBeenCalledWith("text-sm", "font-bold");
```

### モックのクリア

テスト間の汚染を防ぐため、`beforeEach` / `afterEach` でクリアする。

```ts
beforeEach(() => {
  vi.clearAllMocks();   // 呼び出し履歴をリセット（実装はそのまま）
});

afterEach(() => {
  vi.restoreAllMocks(); // spyOn で上書きした実装を元に戻す
});
```

| メソッド | 効果 |
|---------|------|
| `vi.clearAllMocks()` | 呼び出し履歴・戻り値をリセット |
| `vi.resetAllMocks()` | clearAll + mockImplementation もリセット |
| `vi.restoreAllMocks()` | resetAll + spyOn の元実装を復元 |

### msw との使い分け

```ts
// NG: vi.mock で API クライアントを差し替え（実装に依存する）
vi.mock("@external/auth/session", () => ({
  login: vi.fn().mockResolvedValue({ id: "1" }),
}));

// OK: msw で HTTP レイヤーをモック（実装に依存しない）
server.use(
  http.post("/api/auth/login", () =>
    HttpResponse.json({ data: { id: "1" } }),
  ),
);
```

---

## 7. フィクスチャの管理

テスト用のダミーデータは `src/test/fixture/` で一元管理する。

```ts
// src/test/fixture/task.ts
export const mockTask = {
  id: "uuid-1",
  title: "テストタスク",
  status: "todo" as const,
  goalId: "goal-1",
  userId: "user-1",
};

export const mockTaskApiResponse = {
  data: [mockTask],
};
```

---

## 8. msw グローバルハンドラー

`src/test/mock/handlers.ts` には全テスト共通のモックだけを置く。ドメイン固有の API は各テストで `server.use()` で設定する。

```ts
// グローバルハンドラー: 認証 API など
export const handlers = [
  http.get("/api/auth/me", () =>
    HttpResponse.json({ user: { id: "1", email: "test@example.com" } }),
  ),
];

// 各テストで上書き
server.use(
  http.get("/api/tasks", () => HttpResponse.json(mockTaskApiResponse)),
);
```

---

## 9. 運用ルール

### テストを書くタイミング

| シナリオ | テストを書くか |
|----------|--------------|
| 新しいスキーマを追加する | **必ず書く**（正常系・異常系） |
| `lib/` にユーティリティを追加する | **必ず書く**（正常系・異常系） |
| `_logic/` にロジックを切り出す | **必ず書く**（正常系・異常系） |
| 新しいフックを追加する | **必ず書く**（正常系・異常系） |
| 既存ロジックをリファクタリングする | **書いてから移動する** |
| フォーム・インタラクションのある UI を追加する | **書く** |
| 表示専用コンポーネントを追加する | **任意** |
| スタイルの変更のみ | **書かない** |

### PR とテストの関係

- ロジックの追加・変更を含む PR には対応するテストを含める
- UI のみの変更はテスト不要

### CI での扱い

カバレッジが目標を下回っても **CI を落とさない**（現時点）。参考指標として使う。

---

## 10. テスト実行コマンド

```bash
npm run test          # ウォッチモード（開発中）
npm run test:ci       # CI 用（1回実行）
npm run test:watch    # ウォッチモード（明示的）
npm run coverage      # カバレッジレポート生成
```

---

## 11. Coverage 設定

### vitest.config.ts での閾値設定（次フェーズで導入予定）

```ts
export default defineConfig({
  test: {
    // ...既存設定
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/shared/lib/**",
        "src/external/dto/**",
        "src/components/pages/**/api/**",
        "src/components/pages/**/hooks/**",
        "src/server/_logic/**",
      ],
      exclude: ["src/test/**", "**/*.d.ts"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
      },
    },
  },
});
```

現時点ではカバレッジ閾値を設定しない。テストが十分揃った段階で導入する。

---

## 12. 今後の拡張予定

| フェーズ | 内容 |
|----------|------|
| **現在** | スキーマ・ユーティリティのユニットテスト |
| **次フェーズ** | CI カバレッジ閾値の設定（lib: 90% / schemas: 90%） |
| **将来** | Playwright による E2E テスト（ログイン・重要ユーザーフロー） |

