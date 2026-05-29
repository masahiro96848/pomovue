# テスト設計

**更新日**: 2026-05-16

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
| `external/dto/` バリデーション | ユニットテスト | Vitest + Zod | **最高** |
| `src/server/_logic/` ビジネスロジック | ユニットテスト | Vitest | **高** |
| `app/api/` API Routes | 統合テスト | Vitest + fetch | **高** |
| `features/*/hooks/` フック | ユニットテスト（MSW で API モック） | Vitest + MSW + Testing Library | **高** |
| `features/*/components/` Presenter | コンポーネントテスト | Testing Library + user-event | **中** |
| `shared/components/` 共通コンポーネント | コンポーネントテスト | Testing Library | **中** |
| 表示専用 Presenter | 任意 | - | **低** |

### カバレッジ目標

| 領域 | カバレッジ目標 | 理由 |
|------|--------------|------|
| `shared/lib/` | **90%以上** | 純粋関数で書きやすく全体に影響する |
| `external/dto/` | **90%以上** | バリデーションの正確性は重要 |
| `src/server/_logic/` | **80%以上** | API Route から切り出したロジックの中心 |
| `features/*/hooks/` | **80%以上** | API と UI の橋渡しでバグが出やすい |
| `features/*/components/` Presenter | **60%以上** | フォーム・インタラクションの確認 |
| `shared/components/` | **50%以上** | 条件分岐がある共有コンポーネント |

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
├── app/api/
│   ├── goals/
│   │   ├── route.ts
│   │   └── route.test.ts           # ← コロケーション
│   └── tasks/
│       ├── route.ts
│       └── route.test.ts
│
├── server/_logic/
│   └── tasks/
│       ├── build-task-filters.ts
│       └── build-task-filters.test.ts  # ← _logic は src/server/_logic 配下
│
└── features/
    └── goals/
        ├── api/
        │   ├── goals.ts                     # ← API ラッパー（純粋関数）
        │   └── goals.test.ts                # ← コロケーション。fetch をモック
        ├── hooks/
        │   ├── query/
        │   │   ├── useGetGoals.ts           # ← useQuery で薄くラップ（テスト不要）
        │   │   └── useGetGoals.test.ts      # ← 必要なら（薄ラッパー）
        │   └── mutation/
        │       ├── useTaskMutations.ts      # ← 複雑 mutation（state 持つ）
        │       └── useTaskMutations.test.ts # ← 状態遷移をテスト
        └── components/
            └── client/
                └── GoalsList/
                    ├── GoalsListContainer.tsx
                    ├── GoalsListPresenter.tsx
                    └── GoalsListPresenter.test.tsx  # ← コロケーション
```

### `_logic/` ディレクトリの役割

API Route（`route.ts`）から **テスト可能なロジックを切り出す場所**。配置先は `src/server/_logic/{domain}/`（HTTP 層と物理的に分離）。

| 置く対象 | 例 |
|---------|-----|
| データ変換・整形 | API レスポンスの加工、フィルタ条件の構築 |
| DB 集計 | `$queryRaw` で GROUP BY する関数、複合クエリ |
| 外部サービスの操作 | Supabase Auth の呼び出しをまとめた関数 |
| 複雑な条件分岐 | 権限チェック、ステータス遷移の判定 |

**作らないケース**: route.ts が「認証 → schema.parse → Prisma CRUD → レスポンス」だけで完結する場合は `_logic/` 不要。

**設計ルール**:
- 関数は **第 1 引数で `PrismaClient` を受け取る**（`import { prisma }` ではなく注入）
- HTTP 層に依存しない（`Request` / `NextResponse` を引数や戻り値に含めない）
- 戻り値は API レスポンス用の整形済みオブジェクト or 未加工のドメインオブジェクト

### テストファイルの命名規則

| 種別 | 命名 | 例 |
|------|------|----|
| ユニットテスト | `{name}.test.ts` | `utils.test.ts` |
| **API ラッパーのテスト** | `{feature}.test.ts`（`api/` 配下） | `features/goals/api/goals.test.ts` |
| query hook のテスト（任意） | `useGet{Name}.test.ts` | `useGetGoals.test.ts` |
| 複雑 mutation hook のテスト | `use{Domain}Mutations.test.ts` | `useTaskMutations.test.ts` |
| Presenter のテスト | `{Name}Presenter.test.tsx` | `GoalsListPresenter.test.tsx` |
| API Route のテスト | `route.test.ts` | `app/api/goals/route.test.ts` |
| DTO のテスト | `{domain}.dto.test.ts` | `goal.dto.test.ts` |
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

#### スキーマ（バリデーション）

```ts
import { createTaskSchema } from "@external/dto/task/task.dto";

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
import { signupFormSchema } from "@external/dto/auth/auth.dto";

const validInput = {
  email: "test@example.com",
  password: "password123",
  passwordConfirmation: "password123",
};

describe("signupFormSchema", () => {
  it("正常な入力を受け付ける", () => {
    const result = signupFormSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("パスワードと確認が不一致の場合にエラーを返す", () => {
    const result = signupFormSchema.safeParse({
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

#### API Route（Route Handler テスト）

Route Handler 関数を直接 import し、`Request` を渡して `Response` を検証する。Supabase / Prisma は `vi.mock()` でモックする。

**フック・コンポーネントでは msw を使うが、API Route は `vi.mock()` を使う。** サーバーサイドで直接 import しているため msw は使えない。

```ts
import { GET, PATCH } from "./route";
import { createClient } from "@external/client/supabase/server";
import { prisma } from "@external/client/db/prisma";

vi.mock("@external/client/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

// 認証モックヘルパー
function mockAuth(user: { id: string; email: string } | null) {
  const mockSupabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
      updateUser: vi.fn().mockResolvedValue({ error: null }),
    },
  };
  vi.mocked(createClient).mockResolvedValue(mockSupabase as any);
  return mockSupabase;
}

describe("GET /api/settings/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("認証済みユーザーのプロフィールを返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "user-1", email: "test@example.com", name: "テスト太郎",
      timezone: "Asia/Tokyo", createdAt: new Date("2026-01-01"),
    } as any);

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.name).toBe("テスト太郎");
  });

  it("未認証の場合 401 を返す", async () => {
    mockAuth(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/settings/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("バリデーションエラーの場合 422 を返す", async () => {
    mockAuth({ id: "user-1", email: "test@example.com" });

    const req = new Request("http://localhost/api/settings/profile", {
      method: "PATCH",
      body: JSON.stringify({ name: "" }),
    });
    const res = await PATCH(req);

    expect(res.status).toBe(422);
  });
});
```

**テストケースの基本パターン（API Route）:**

| パターン | ステータス | 例 |
|---------|----------|-----|
| 正常系 | 200 / 201 | 認証済み + 有効なデータ |
| 未認証 | 401 | Supabase getUser が null |
| バリデーションエラー | 422 | Schema の safeParse 失敗 |
| Not Found | 404 | DB にレコードが存在しない |
| ビジネスロジックエラー | 400 | パスワード不一致など |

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
      include: ["src/shared/lib/**", "src/external/dto/**", "src/features/**/hooks/**"],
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

