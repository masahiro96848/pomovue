# テスト設計

**更新日**: 2026-04-24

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
| `lib/` ユーティリティ | ユニットテスト | Vitest | **最高** |
| `schemas/` バリデーション | ユニットテスト | Vitest + Zod | **最高** |
| `app/api/*/_logic/` ビジネスロジック | ユニットテスト | Vitest | **高** |
| `app/api/` API Routes | 統合テスト | Vitest + fetch | **高** |
| `features/` フック | ユニットテスト（MSW で API モック） | Vitest + MSW + Testing Library | **高** |
| `features/` フォーム・UI | コンポーネントテスト | Testing Library + user-event | **中** |
| `components/` 共通コンポーネント | コンポーネントテスト | Testing Library | **中** |
| 表示専用コンポーネント | 任意 | - | **低** |

### カバレッジ目標

| 領域 | カバレッジ目標 | 理由 |
|------|--------------|------|
| `lib/` | **90%以上** | 純粋関数で書きやすく全体に影響する |
| `schemas/` | **90%以上** | バリデーションの正確性は重要 |
| `app/api/*/_logic/` | **80%以上** | API Route から切り出したロジックの中心 |
| `features/` フック | **80%以上** | API と UI の橋渡しでバグが出やすい |
| `features/` UI | **60%以上** | フォーム・インタラクションの確認 |
| `components/` | **50%以上** | 条件分岐がある共有コンポーネント |

### 何をテストしないか

- **スナップショットテスト**: UI の見た目変更で大量に壊れる
- **外部ライブラリの動作**: shadcn/ui・Next.js が正しく動くかは確認不要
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

---

## 4. ディレクトリ構成

テストファイルはソースファイルと同じディレクトリにコロケーションする。グローバルセットアップは `src/test/` に置く。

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
│       └── index.ts
│
├── lib/
│   ├── utils.ts
│   ├── utils.test.ts               # ← コロケーション
│   ├── errors.ts
│   └── errors.test.ts
│
├── schemas/
│   ├── auth.ts
│   ├── auth.test.ts
│   ├── task.ts
│   ├── task.test.ts
│   ├── settings.ts
│   ├── settings.test.ts
│   ├── goal.ts
│   ├── goal.test.ts
│   ├── time-entry.ts
│   ├── time-entry.test.ts
│   ├── weekly-review.ts
│   └── weekly-review.test.ts
│
├── app/api/v1/
│   ├── auth/
│   │   ├── _logic/                 # API Route 固有のロジック
│   │   │   └── auth-service.ts
│   │   ├── login/route.ts
│   │   ├── signup/route.ts
│   │   └── logout/route.ts
│   └── tasks/
│       ├── _logic/                 # 複雑なロジックがあるときだけ作る
│       │   ├── build-task-filters.ts
│       │   └── build-task-filters.test.ts
│       └── route.ts
│
└── features/
    └── auth/
        ├── hooks/
        │   ├── useLogin.ts
        │   └── useLogin.test.ts
        └── components/
            ├── LoginForm.tsx
            └── LoginForm.test.tsx
```

### `_logic/` ディレクトリの役割

API Route（`route.ts`）から **テスト可能なロジックを切り出す場所**。

| 置く対象 | 例 |
|---------|-----|
| データ変換・整形 | API レスポンスの加工、フィルタ条件の構築 |
| 外部サービスの操作 | Supabase Auth の呼び出しをまとめた関数 |
| 複雑な条件分岐 | 権限チェック、ステータス遷移の判定 |

**作らないケース**: route.ts が「認証 → schema.parse → Prisma CRUD → レスポンス」だけで完結する場合は `_logic/` 不要。

### テストファイルの命名規則

| 種別 | 命名 | 例 |
|------|------|----|
| ユニットテスト | `{name}.test.ts` | `utils.test.ts` |
| フックのテスト | `use{Name}.test.ts` | `useLogin.test.ts` |
| コンポーネントのテスト | `{Name}.test.tsx` | `LoginForm.test.tsx` |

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

#### スキーマ（バリデーション）

```ts
import { createTaskSchema } from "@schemas/task";

const validInput = {
  goalId: "550e8400-e29b-41d4-a716-446655440000",
  title: "テストタスク",
};

describe("createTaskSchema", () => {
  it("正常な入力を受け付ける", () => {
    const result = createTaskSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("タイトルが空の場合にエラーを返す", () => {
    const result = createTaskSchema.safeParse({ ...validInput, title: "" });
    expect(result.success).toBe(false);
  });

  it("タイトルが200文字の場合に正常に受け付ける", () => {
    const result = createTaskSchema.safeParse({ ...validInput, title: "あ".repeat(200) });
    expect(result.success).toBe(true);
  });

  it("タイトルが201文字の場合にエラーを返す", () => {
    const result = createTaskSchema.safeParse({ ...validInput, title: "あ".repeat(201) });
    expect(result.success).toBe(false);
  });
});
```

#### スキーマ（refine を含むバリデーション）

`.refine()` はフィールド間の依存関係を持つため、壊れやすい。必ずテストする。

```ts
import { signupSchema } from "@schemas/auth";

const validInput = {
  email: "test@example.com",
  password: "password123",
  passwordConfirmation: "password123",
};

describe("signupSchema", () => {
  it("正常な入力を受け付ける", () => {
    const result = signupSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("パスワードと確認が不一致の場合にエラーを返す", () => {
    const result = signupSchema.safeParse({
      ...validInput,
      passwordConfirmation: "different",
    });
    expect(result.success).toBe(false);
  });
});
```

#### ユーティリティ（純粋関数）

```ts
import { cn } from "@lib/utils";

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

#### フック（MSW + renderHook）

```ts
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mock/server";

describe("useLogin", () => {
  it("ログイン成功時にリダイレクトする", async () => {
    server.use(
      http.post("/api/auth/login", () =>
        HttpResponse.json({ user: { id: "1" } }),
      ),
    );

    const { result } = renderHook(() => useLogin());
    // ...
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
vi.mock("@features/auth/api", () => ({
  login: vi.fn().mockResolvedValue({ id: "1" }),
}));

// OK: msw で HTTP レイヤーをモック（実装に依存しない）
server.use(
  http.post("/api/v1/auth/login", () =>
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
| 新しいスキーマを追加する | **必ず書く**（TDD: テストを先に書く） |
| `lib/` にユーティリティを追加する | **必ず書く**（TDD: テストを先に書く） |
| `_logic/` にロジックを切り出す | **必ず書く**（TDD: テストを先に書く） |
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
npm run test          # ウォッチモード（開発中）— TDD ではこれを常時起動
npm run test:ci       # CI 用（1回実行）
npm run test:watch    # ウォッチモード（明示的）
npm run coverage      # カバレッジレポート生成
```

**TDD 開発中は `npm run test` のウォッチモードを常時起動する。** ファイル保存のたびに関連テストが自動実行され、Red→Green のフィードバックが秒単位で得られる。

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
      include: ["src/lib/**", "src/schemas/**"],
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
| **現在** | スキーマ・ユーティリティのユニットテスト（TDD） |
| **次フェーズ** | CI カバレッジ閾値の設定（lib: 90% / schemas: 90%） |
| **将来** | Playwright による E2E テスト（ログイン・重要ユーザーフロー） |

---

## 13. TDD ワークフロー

### 概要

`schemas/`・`lib/`・`_logic/` の 3 レイヤーで TDD（テスト駆動開発）を採用する。目的はテストを増やすことではなく、**テストを先に書くことで仕様を明確にし、最小限の実装に集中する**こと。

### TDD 適用対象

| レイヤー | TDD | 理由 |
|---------|-----|------|
| `schemas/` | **必須** | 入出力が明確。Red→Green が最速で回る |
| `lib/` | **必須** | 純粋関数。仕様をテストで書くのが自然 |
| `app/api/*/_logic/` | **必須** | Route から切り出した時点でテストを書く |
| `features/hooks` | 任意 | MSW セットアップが重い。複雑なロジックがある場合のみ |
| `components/` / `app/` | 適用しない | UI はテストファーストのコスパが悪い |

### Red → Green → Refactor サイクル

```
1. [Red]      テストを 1 つ書く → 実行して失敗を確認
2. [Green]    テストを通す最小限の実装を書く
3. [Refactor] テストが緑のまま実装を整理する
4. → 次のテストケースへ
```

**1 サイクルの粒度は小さく保つ。** 1 つの `it()` を追加 → 実装 → 次の `it()` へ。

### テストケース設計チェックリスト

新しいスキーマ・関数を書く前に、以下の 3 パターンでテストケースを洗い出す。

| パターン | 観点 | 例（createTaskSchema） |
|---------|------|----------------------|
| **正常系** | 有効な入力 → 成功 | 必須フィールドのみ / 全フィールド指定 |
| **異常系** | 不正な入力 → 適切なエラー | title 空 / goalId が UUID でない |
| **境界値** | エッジケース | title 200 文字（OK）/ 201 文字（NG） |

全パターン網羅ではなく **「壊れたら困るパスだけ」** に絞る。`.refine()` を使うスキーマはフィールド間の依存があるため必ずテストする。

### 導入対象テスト一覧（現時点）

| ファイル | テスト対象 | 注目ポイント |
|---------|-----------|------------|
| `schemas/auth.test.ts` | loginSchema, signupSchema | signupSchema の `.refine()`（パスワード一致） |
| `schemas/task.test.ts` | createTaskSchema, updateTaskSchema | title の min/max、UUID バリデーション |
| `schemas/settings.test.ts` | updateProfileSchema, changePasswordSchema | changePasswordSchema の `.refine()`（パスワード一致） |
| `schemas/goal.test.ts` | createGoalSchema, updateGoalSchema | name の min/max、日付フォーマット |
| `schemas/time-entry.test.ts` | createTimeEntrySchema | enum + datetime + 数値（min: 1） |
| `schemas/weekly-review.test.ts` | updateWeeklyReviewSchema | enum バリデーション、文字数上限 |
| `lib/errors.test.ts` | AppError | code → HTTP ステータスのマッピング |
| ~~`lib/utils.test.ts`~~ | ~~cn()~~ | **対応済み** |

### TDD 実践例: Schema を追加する場合

**課題**: `createTaskSchema` に `estimatedMinutes`（見積もり時間）を追加する

#### Step 1: Red — テストを先に書く

```ts
// schemas/task.test.ts に追加
describe("createTaskSchema - estimatedMinutes", () => {
  it("1〜480 の整数を受け付ける", () => {
    const result = createTaskSchema.safeParse({ ...validInput, estimatedMinutes: 25 });
    expect(result.success).toBe(true);
  });

  it("0 以下はエラーを返す", () => {
    const result = createTaskSchema.safeParse({ ...validInput, estimatedMinutes: 0 });
    expect(result.success).toBe(false);
  });

  it("未指定でも受け付ける（optional）", () => {
    const result = createTaskSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });
});
```

```bash
npm run test  # → 3 件 FAIL（Red）
```

#### Step 2: Green — 最小限の実装

```ts
// schemas/task.ts
export const createTaskSchema = z.object({
  // ...既存フィールド
  estimatedMinutes: z.number().int().min(1).max(480).optional(),
});
```

```bash
npm run test  # → 3 件 PASS（Green）
```

#### Step 3: Refactor — 必要ならメッセージを追加

```ts
estimatedMinutes: z
  .number()
  .int("整数で入力してください")
  .min(1, "1分以上で入力してください")
  .max(480, "480分以内で入力してください")
  .optional(),
```

```bash
npm run test  # → 3 件 PASS のまま（Refactor 完了）
```

### TDD 実践例: ユーティリティ関数を追加する場合

**課題**: `formatDuration(minutes: number): string` を `lib/` に追加する

#### Step 1: Red

```ts
// lib/utils.test.ts に追加
describe("formatDuration", () => {
  it("60 未満は「Xm」形式で返す", () => {
    expect(formatDuration(25)).toBe("25m");
  });

  it("60 以上は「Xh Ym」形式で返す", () => {
    expect(formatDuration(90)).toBe("1h 30m");
  });

  it("ちょうど 60 分は「1h」で返す", () => {
    expect(formatDuration(60)).toBe("1h");
  });

  it("0 分は「0m」で返す", () => {
    expect(formatDuration(0)).toBe("0m");
  });
});
```

#### Step 2: Green

```ts
// lib/utils.ts に追加
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
```

#### Step 3: Refactor

この場合はリファクタリング不要。次の機能へ進む。
