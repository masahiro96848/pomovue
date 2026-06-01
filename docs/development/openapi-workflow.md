# OpenAPI ワークフロー（Spec-first）

**更新日**: 2026-05-31

API の Source of Truth は `api-spec/openapi.yaml`（手書き）。Web / Mobile クライアントはこの仕様から自動生成する。

---

## 1. なぜ Spec-first か

| 観点 | Code-first（hono-openapi 等で自動生成） | **Spec-first（手書き YAML）** |
|---|---|---|
| 仕様と実装のずれ | 起きにくい（コードから生成） | CI チェックで担保 |
| フレームワーク非依存 | Hono にロックイン | 仕様だけあれば実装は何でも OK |
| サーバ移行時の柔軟性 | サーバ書き直し時に仕様も再生成 | 仕様は変わらず、実装だけ書き直せる |
| 学習コスト | フレームワーク固有の書き方を覚える | OpenAPI 標準のみ |
| 採用判断 | Hono lock-in を受け入れるなら楽 | **長期的柔軟性とポータビリティを優先** |

Phase 3 では Spec-first を採用。Hono を Node や Bun に移植する余地、将来サーバを別言語に書き換える可能性に備える。

---

## 2. ファイル配置

```
project root/
├── api-spec/
│   ├── openapi.yaml             # 単一仕様ファイル（小規模なうちはこれで十分）
│   └── schemas/                 # スキーマ部品を分割する場合（任意）
│       ├── User.yaml
│       ├── Goal.yaml
│       └── ...
└── src/
    └── external/api-client/
        ├── client.ts            # openapi-fetch インスタンス
        └── generated/           # openapi-generator 出力（.gitignore）
            └── ...
```

仕様の規模が大きくなったら `schemas/` に分割。OpenAPI 3.1 の `$ref` で他ファイルを参照可能。

---

## 3. openapi.yaml の書き方（基本）

```yaml
openapi: 3.1.0
info:
  title: Pomovue API
  version: 1.0.0
  description: Pomovue の REST API 仕様
servers:
  - url: https://api.pomovue.com
    description: 本番
  - url: http://localhost:8788
    description: ローカル開発（wrangler dev）

components:
  securitySchemes:
    Cookie:
      type: apiKey
      in: cookie
      name: better-auth.session_token
    Bearer:
      type: http
      scheme: bearer

  schemas:
    Error:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code: { type: string }
            message: { type: string }
            details: { type: object, additionalProperties: true }

    Goal:
      type: object
      required: [id, name, createdAt]
      properties:
        id: { type: string, format: uuid }
        name: { type: string, minLength: 1, maxLength: 100 }
        color: { type: string, nullable: true }
        status: { type: string, enum: [active, archived] }
        createdAt: { type: string, format: date-time }

security:
  - Cookie: []
  - Bearer: []

paths:
  /api/goals:
    get:
      operationId: listGoals
      summary: ゴール一覧取得
      parameters:
        - name: status
          in: query
          schema: { type: string, enum: [active, archived] }
      responses:
        "200":
          description: 成功
          content:
            application/json:
              schema:
                type: object
                required: [data]
                properties:
                  data:
                    type: array
                    items: { $ref: '#/components/schemas/Goal' }
        "401":
          description: 未認証
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Error' }

    post:
      operationId: createGoal
      summary: ゴール作成
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [name]
              properties:
                name: { type: string, minLength: 1, maxLength: 100 }
                color: { type: string }
      responses:
        "201":
          description: 作成成功
          content:
            application/json:
              schema:
                type: object
                required: [data]
                properties:
                  data: { $ref: '#/components/schemas/Goal' }
```

### 書く時のコツ

- **`operationId` を必ず付ける** — クライアント生成時にメソッド名になる
- **`security` をパス単位で上書き** — 認証不要なエンドポイント（`/api/auth/sign-up` 等）は `security: []` で空に
- **`$ref` で再利用** — Error スキーマや共通レスポンス型は components に集約
- **エラーレスポンスを全部書く** — 401/400/404/500 等を responses に追加

---

## 4. クライアント生成

生成はすべて **npm で完結**する（Docker は使わない）。ツールによって Java 依存の有無が分かれる点だけ注意する。

| 生成対象 | ツール | Java |
|---|---|---|
| TS 型（Web / React Native） | `openapi-typescript` | 不要 |
| Dart SDK（Flutter, 将来） | `@openapitools/openapi-generator-cli` | **必要**（生成環境に JRE） |

> `@openapitools/openapi-generator-cli` は generator 本体（jar）を DL するだけで、**実行には Java ランタイムが別途必要**。一方 TS 型生成（`openapi-typescript`）は純粋な Node 製なので Java 不要。Web 中心の現フェーズは TS 生成のみで完結する。

### TS クライアント生成（Web / React Native 用）— Docker / Java 不要

軽量な型のみ生成 + openapi-fetch を組み合わせる方式を推奨：

```bash
# 依存追加（いずれも Node 製、Java/Docker 不要）
npm install --save-dev openapi-typescript
npm install openapi-fetch

# 型生成（openapi-typescript）— 超軽量
npx openapi-typescript api-spec/openapi.yaml -o src/external/api-client/generated/types.ts
```

```ts
// src/external/api-client/client.ts
import createClient from "openapi-fetch";
import type { paths } from "./generated/types";

export const apiClient = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:8788",
  credentials: "include",  // Cookie 送信
});
```

### Dart クライアント生成（Flutter 用、将来）

```bash
npx openapi-generator-cli generate \
  -i api-spec/openapi.yaml \
  -g dart-dio \
  -o mobile/lib/api
```

### React Native（Bearer Token 用、将来）

TS なので Web と同じ `openapi-typescript` + `openapi-fetch` を使う。Bearer Token を `Authorization` ヘッダで付与する設定だけ別：

```ts
const mobileClient = createClient<paths>({
  baseUrl: "https://api.pomovue.com",
  headers: () => ({ Authorization: `Bearer ${sessionStore.token}` }),
});
```

---

## 5. npm scripts（例）

```json
{
  "scripts": {
    "api:lint": "redocly lint api-spec/openapi.yaml",
    "api:gen:ts": "openapi-typescript api-spec/openapi.yaml -o src/external/api-client/generated/types.ts",
    "api:gen:dart": "openapi-generator-cli generate -i api-spec/openapi.yaml -g dart-dio -o mobile/lib/api",
    "api:gen": "npm run api:gen:ts"
  }
}
```

開発時は `api:gen` を schema 変更ごとに実行。CI で型整合性チェックも走らせる。

---

## 6. 仕様と実装の同期チェック（CI）

Spec-first の最大の課題は **仕様と実装のずれ**。以下の手段で防御する。

### A. 静的チェック（lint）

```bash
npx redocly lint api-spec/openapi.yaml
```

仕様自体の文法・命名規則の違反を検出。CI に組み込む。

### B. 実行時整合チェック

選択肢:

| 方法 | 特徴 |
|---|---|
| **Schemathesis** | 仕様から property-based テストを自動生成して本物の API を叩く。バグ発見能力高い |
| **Prism (Stoplight)** | 仕様から mock サーバ起動 → クライアントテストに使う。実装の整合は別途 |
| **Hono 側で Valibot バリデータをスキーマ駆動** | リクエスト/レスポンスを Valibot で検証 → 仕様外データを検知 |
| **Vitest + openapi-fetch** | 型エラーで実装ミスがコンパイル時に出る（型が一致しなければビルド失敗） |

Pomovue 規模では「**型エラー + Vitest 統合テスト**」で十分。Schemathesis は重要 API（決済等）が出てきたら追加検討。

### C. PR チェックの推奨

GitHub Actions で:

1. `npm run api:lint` — 仕様の文法
2. `npm run api:gen` — 型生成（差分がないことを確認）
3. `npm run typecheck` — 実装が型に合うか
4. `npm run test:ci` — 実テスト

これで実装が仕様からずれた瞬間に CI が落ちる。

---

## 7. バージョニング

### 仕様のバージョン

`info.version` を SemVer で管理:

| 変更内容 | 上げ方 |
|---|---|
| 破壊的変更（既存 endpoint 削除、レスポンス型変更等） | major |
| 後方互換な追加（新 endpoint、optional フィールド追加） | minor |
| ドキュメント・description のみの修正 | patch |

### URL バージョン

Pomovue は当面 `/api/*` 単一系統で運用。破壊的変更は本番ユーザーが増えてから `/api/v2/*` 等を検討。

---

## 8. Mobile（将来）への配布

React Native / Flutter からの API クライアント共有：

| クライアント | 方法 |
|---|---|
| Web（Vite + React） | リポジトリ内で `npm run api:gen:ts` |
| React Native | 同じリポジトリ内 or npm パッケージで配布 |
| Flutter | `npm run api:gen:dart` の出力を Flutter プロジェクトに配置（モノレポなら共有可） |

リポジトリ構成（モノレポ）に移行する判断は Mobile 着手時に再検討（[architecture.md](./architecture.md) 参照）。

---

## 9. Swagger UI（任意・開発時）

開発時のみ Hono に Swagger UI を載せて仕様確認を楽にする：

```ts
import { swaggerUI } from "@hono/swagger-ui";

if (import.meta.env.DEV) {
  app.get("/docs", swaggerUI({ url: "/api-spec/openapi.yaml" }));
}
```

本番では Swagger UI を **無効化** or **アクセス制限**。

---

## 10. 開発フロー（推奨）

```
1. api-spec/openapi.yaml を編集（新 endpoint 追加 / 既存変更）
2. npm run api:lint で仕様検証
3. npm run api:gen で型生成
4. Web フロントの components/pages/{domain}/.../{op}/api/ で新クライアント関数を実装（openapi-fetch 経由）
5. Hono の src/server/routes/{X}.ts に endpoint 実装（仕様に従って）
6. _logic に純粋関数を抽出してテストを書く
7. npm run typecheck / test:ci / lint:check
8. PR
```

---

## 関連ドキュメント

- [api-routes.md](./api-routes.md) — Hono ルートの書き方・設計方針
- [architecture.md](./architecture.md) — ディレクトリ設計全体像（api-spec/ の位置づけ）
- [better-auth-setup.md](./better-auth-setup.md) — Better Auth の OpenAPI security 定義
- [testing.md](./testing.md) — Hono Test と openapi-fetch のテストパターン
