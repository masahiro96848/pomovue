# テスト設計

**更新日**: 2026-04-21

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
| `repositories/` データアクセス | 統合テスト（テスト用 DB） | Vitest + Prisma | **高** |
| `services/` ビジネスロジック | ユニットテスト（Repository モック） | Vitest | **高** |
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
| `services/` | **80%以上** | ビジネスロジックの中心 |
| `repositories/` | **70%以上** | データアクセスの正確性 |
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
│   ├── task.ts
│   └── task.test.ts
│
├── services/
│   ├── task-service.ts
│   └── task-service.test.ts
│
├── repositories/
│   ├── task-repository.ts
│   └── task-repository.test.ts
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
describe("TaskService", () => {
  // 正常系
  it("タスクを作成して返す", async () => { ... });

  // 異常系
  it("タイトルが空の場合にバリデーションエラーを返す", async () => { ... });

  // 境界値
  it("タイトルが100文字の場合に正常に作成できる", async () => { ... });
});
```

### describe / it の命名規則

```ts
// describe: テスト対象の関数名・コンポーネント名
describe("createTask", () => {
  // it: 「〜すると〜になる」「〜のとき〜を返す」形式（日本語）
  it("正常な入力でタスクを作成する", async () => { ... });
  it("タイトルが空の場合にエラーを返す", async () => { ... });
});
```

### レイヤー別テストパターン

#### ユーティリティ / スキーマ（純粋関数）

```ts
import { createTimeEntrySchema } from "@/schemas/time-entry";

describe("createTimeEntrySchema", () => {
  it("正常な入力を受け付ける", () => {
    const result = createTimeEntrySchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("durationMinutes が 0 の場合にエラーを返す", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, durationMinutes: 0 });
    expect(result.success).toBe(false);
  });
});
```

#### Service 層（Repository モック）

```ts
import { vi } from "vitest";

describe("TaskService", () => {
  const mockRepo = {
    findByUserId: vi.fn(),
    create: vi.fn(),
  };

  it("ユーザーのタスク一覧を返す", async () => {
    mockRepo.findByUserId.mockResolvedValue([{ id: "1", title: "テスト" }]);
    const service = new TaskService(mockRepo);
    const tasks = await service.getTasksByUser("user-1");
    expect(tasks).toHaveLength(1);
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

### アサーションの指針

```ts
// ✅ 具体的な値で確認
expect(result.current.tasks).toHaveLength(2);
expect(result.current.error).toBe("データの取得に失敗しました");

// ✅ DOM の存在確認
expect(screen.getByText("ログイン")).toBeInTheDocument();
expect(screen.queryByText("エラー")).not.toBeInTheDocument();

// ❌ スナップショットは使わない
// ❌ 実装の内部状態を直接確認しない
```

---

## 6. フィクスチャの管理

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

## 7. msw グローバルハンドラー

`src/test/mock/handlers.ts` には全テスト共通のモックだけを置く。ドメイン固有の API は各テストで `server.use()` で設定する。

```ts
// ✅ グローバルハンドラー: 認証 API など
export const handlers = [
  http.get("/api/auth/me", () =>
    HttpResponse.json({ user: { id: "1", email: "test@example.com" } }),
  ),
];

// ✅ 各テストで上書き
server.use(
  http.get("/api/tasks", () => HttpResponse.json(mockTaskApiResponse)),
);
```

---

## 8. 運用ルール

### テストを書くタイミング

| シナリオ | テストを書くか |
|----------|--------------|
| 新しいフック・サービスを追加する | **必ず書く**（正常系・異常系） |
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

## 9. テスト実行コマンド

```bash
npm run test          # ウォッチモード（開発中）
npm run test:ci       # CI 用（1回実行）
npm run test:watch    # ウォッチモード（明示的）
npm run coverage      # カバレッジレポート生成
```

---

## 10. 今後の拡張予定

| フェーズ | 内容 |
|----------|------|
| **現在** | ユーティリティ・スキーマ・サービスのユニットテスト |
| **次フェーズ** | CI カバレッジ閾値の設定（lib: 90% / schemas: 90%） |
| **将来** | Playwright による E2E テスト（ログイン・重要ユーザーフロー） |
