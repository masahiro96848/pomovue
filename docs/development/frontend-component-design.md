# フロントエンド コンポーネント設計

**更新日**: 2026-06-01
**対象スタック**: Vite + React 19 + React Router v7（Library mode / SPA）+ TanStack Query + openapi-fetch

---

## 0. このドキュメントの位置づけ

`goals`（ゴール一覧）画面を例に、ルートから末端 UI までの **コンポーネント設計を実践的に解説**する。ディレクトリの正式な定義は [architecture.md](./architecture.md)、命名・コーディング規約は [coding-standards.md](./coding-standards.md)、状態管理・フックの詳細は [state-and-hooks.md](./state-and-hooks.md) を参照。

---

## 1. 設計思想：3つの原則

| 原則 | 意味 |
|---|---|
| **Colocation（近接配置）** | 使う場所の近くに置く。「画面 × 操作」の単位で `api` / `hooks` / `ui` を1か所に凝集する |
| **Pages（画面単位分割）** | `src/components/pages/{domain}/{list,detail}/` に画面ごとの実装を閉じ込める |
| **責務分離** | データ取得(hooks) / 状態管理(index) / 配置(template) / 表示(presenter) を別ファイルに分ける |

旧スタックの `features/` を廃止し、**「機能(feature)」ではなく「画面(page)」を軸**にしたのがポイント。1つの画面に必要なものが1つのディレクトリツリーに全部入っているので、「この画面を直すならこのフォルダだけ見ればいい」状態を作る。

---

## 2. レイヤー全体像（上から下への一方向）

```
src/pages/                ← ルーティングだけ（薄い shell）
   ↓ 呼ぶ
src/components/pages/      ← 画面の実装本体（ここが主役）
   ↓ 使う
src/shared/ & src/lib/     ← 横断の汎用パーツ・ユーティリティ
src/external/api-client/   ← openapi-fetch（API 通信）
```

- `components/pages/{domain}` 同士の **相互 import は禁止**（凝集を守る。共通化は `shared/` へ引き上げる）
- Web（`components/pages`）と API（`server/`）は同じリポジトリだが **相互参照禁止**（完全分離）

---

## 3. 1画面の中身：index / template / presenter パターン

画面（domain × list/detail）は **3つの役割**に分かれる。これが設計の心臓部。

```
src/components/pages/goals/list/
├── index.tsx          ← ① Container（状態のオーケストレーション）
├── template.tsx       ← ② Layout（配置）
└── components/
    ├── list/          ← 操作: 一覧表示
    │   ├── presenter.tsx   ← ③ UI 組み立て
    │   ├── ui/             ←   末端の表示部品（GoalTable, GoalFilter…）
    │   ├── hooks/          ←   useGetGoals（useQuery）
    │   └── api/            ←   fetchGoals（openapi-fetch ラッパー）
    ├── create/        ← 操作: 作成（同じ4点セット）
    ├── update/        ← 操作: 更新
    └── delete/        ← 操作: 削除
```

### export 名の規約

ファイル名は小文字固定（`index.tsx` / `template.tsx` / `presenter.tsx`）。**export するコンポーネント名に役割を表す接尾辞を付ける**（アロー関数 + `export const`。名前だけで「どの層か」が分かるようにする）。

| ファイル | export 名 | 例 |
|---|---|---|
| `index.tsx` | `〇〇Page` | `GoalsListPage` |
| `template.tsx` | `〇〇Template` | `GoalsListTemplate` |
| `presenter.tsx` | `〇〇Presenter` | `GoalsListPresenter`（操作ごとに 1 つ） |

### ① index.tsx = Container（hooks を呼ぶ人）

画面で必要な hooks（取得・更新・UI 状態）を**全部ここで呼び**、結果を props にまとめて `template` へ渡すだけ。JSX は組み立てない。

```tsx
// src/components/pages/goals/list/index.tsx
export const GoalsListPage = (): JSX.Element => {
  const [filter, setFilter] = useState<"active" | "archived">("active");

  const { data: goals, isPending } = useGetGoals(filter);  // 取得
  const { mutateAsync: createGoal } = useCreateGoal();     // 更新
  const modal = useModal();                                // UI 状態

  return (
    <GoalsListTemplate
      goals={goals}
      isPending={isPending}
      filter={filter}
      onFilterChange={setFilter}
      isCreateOpen={modal.isOpen}
      onOpenCreate={modal.open}
      onCreate={createGoal}
    />
  );
};
```

→ **「この画面はどんな状態を持つか」が index.tsx を見れば一目で分かる。**

### ② template.tsx = Layout（並べる人）

props を受け取り、presenter と modal を**配置するだけ**。hook は一切呼ばない。再レンダリングを抑えるため `React.memo` で包む。

```tsx
// src/components/pages/goals/list/template.tsx
export const GoalsListTemplate = React.memo((props: GoalsListTemplateProps): JSX.Element => {
  return (
    <>
      <GoalsListPresenter
        goals={props.goals}
        isPending={props.isPending}
        filter={props.filter}
        onFilterChange={props.onFilterChange}
        onOpenCreate={props.onOpenCreate}
      />
      <CreateGoalModal
        isOpen={props.isCreateOpen}
        onCreate={props.onCreate}
      />
    </>
  );
});
```

→ **「この画面はどんなパーツとモーダルで構成されるか」が template を見れば分かる。**

> 単一 presenter の簡素な画面は `template.tsx` を省略し、`index.tsx` → `presenter.tsx` の2層にしてよい。

### ③ presenter.tsx = UI 組み立て（JSX を返す人）

操作（`{op}`）ごとに1つ。`ui/` の末端部品を集約して JSX を組み立てる。**`useState` / `useEffect` は原則禁止**で、すべて props で受け取る（データ取得もここではしない）。

```tsx
// src/components/pages/goals/list/components/list/presenter.tsx
export const GoalsListPresenter = (props: GoalsListPresenterProps): JSX.Element => {
  if (props.isPending) return <PageLoading />;
  if (props.goals.length === 0) return <EmptyState />;

  return (
    <div>
      <GoalFilter value={props.filter} onChange={props.onFilterChange} />
      <GoalTable goals={props.goals} />
      <Button onClick={props.onOpenCreate}>ゴールを追加</Button>
    </div>
  );
};
```

→ **presenter は「props を見た目に変換する純粋な関数」に近い。** だからテストしやすい。

---

## 4. 操作(op)配下の api / hooks：データの流れ

各操作の下に `api/`（通信）と `hooks/`（React 連携）が分かれている。

### api/ = openapi-fetch を呼ぶ「純粋関数」（hook ではない）

```ts
// components/pages/goals/list/components/list/api/goals.ts
import { apiClient } from "@external/api-client/client";
import { throwApiError } from "@external/api-client/error";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

export const fetchGoals = async (status?: "active" | "archived"): Promise<Goal[]> => {
  const { data, error } = await apiClient.GET("/api/goals", { params: { query: { status } } });
  if (error) throwApiError(error, "ゴールの取得に失敗しました");
  return data.data;
};
```

ポイント：

- **型は手書きしない。** `api-spec/openapi.yaml` から生成された型（`components["schemas"]["Goal"]`）を使う
- React に依存しない純粋 async 関数なので、そのまま単体テストできる
- エラーは `throwApiError` で統一（401 は自動リダイレクト）

### hooks/ = TanStack Query で包む

```ts
// components/pages/goals/list/components/list/hooks/useGetGoals.ts
import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoals } from "../api/goals";

export const useGetGoals = (status?: "active" | "archived") =>
  useQuery({ queryKey: goalKeys.list({ status }), queryFn: () => fetchGoals(status) });
```

> `queryKey` は文字列直書きせず **Factory（`{domain}Keys`）** 経由で指定する。Factory は `components/pages/{domain}/shared/queryKeys.ts` に置く（[state-and-hooks.md](./state-and-hooks.md) §2.4）。

**大原則：「React state が要るときだけ hook」。** 単に API を投げて待つだけなら `api/` の純粋関数で済ませ、`useQuery` / `useMutation` / `useState` / 楽観的更新が必要なときだけ `hooks/` を作る。

| あれば hook | なければ純粋関数で OK（api/ に置く） |
|---|---|
| TanStack Query を使う（`useQuery` / `useMutation`） | state なし、副作用なし |
| `useState` でローカル UI 状態を持つ | 関数を呼ぶだけ |
| 楽観的更新（`onMutate` + ロールバック） | 投げて結果待つだけ |

> 楽観的更新（即時 UI 反応）が必要なときの `onMutate` / `onError` / `onSettled` の書き方は [state-and-hooks.md](./state-and-hooks.md) §3.2 を参照。

---

## 5. 操作(op)の切り分けと命名

`list` / `create` / `update` / `delete` は**よく出る一般形にすぎない**。集計・検索・状態変更など CRUD に収まらない操作の切り分けと命名は、以下の原則に従う。

### 大原則：`{op}` = CRUD の動詞ではなく「独立した UI を持つユーザー操作」

ある処理を別フォルダ（`{op}`）に切り出すかは、**HTTP メソッドではなく次の2点**で決める。

| 判定軸 | Yes なら |
|---|---|
| **独立した presenter（UI）を持つか？** | 独立した `{op}` にする |
| **ユーザーから見て別の「操作」か？** | intent で命名する |

→ 「API が1本増えたら `{op}` を1つ作る」ではない。**画面上で独立した塊（専用の表示 + 専用の api/hooks）になって初めて `{op}`**。迷ったら「**専用の `presenter` を書きたくなるか？**」を基準にする（書きたくなる＝独立した `{op}`、ならない＝既存操作の `ui/` か `{domain}/shared/`）。

### 命名は「動詞 or 動詞-名詞」で intent を表す

CRUD に収まらないものは、**ドメインのユーザー操作をそのまま名前にする**（kebab-case）。

| 操作の種類 | 命名例 | 補足 |
|---|---|---|
| 一覧取得 | `list` | 一般形 |
| 作成フォーム | `create` | 一般形 |
| 更新 / 削除 | `update` / `delete` | 一般形 |
| 検索 | `search` | 専用の検索 API + 結果表示があるとき |
| 集計・分析表示 | `insights` / `summary` / `stats` | プロジェクトで**1語に統一**（集計系は `insights` に寄せる） |
| 状態変更 | `complete` / `archive` / `toggle-status` | ドメインの動詞で（「PATCH だから update」にしない） |
| 並べ替え | `reorder` | |
| 一括操作 | `bulk-delete` / `bulk-archive` | `bulk-` 接頭辞 |
| 入出力 | `export` / `import` | |

ポイントは **「DB 操作の種類」ではなく「ユーザーが何をするか」で名付ける**こと。`complete`（タスク完了）を `update` と呼ぶと、画面の意図がフォルダ名から消える。

### 「集計」「検索」を切り出すかの具体判断

| 操作 | 切り出さない（既存に含める） | 独立した `{op}` にする |
|---|---|---|
| **検索** | 既存リストを絞り込む入力欄だけ → `list/ui/GoalSearch.tsx` | 専用の検索結果ビュー・検索 API を持つ → `search/` |
| **集計・分析** | サマリーカード1枚程度 → `list/ui/` か `{domain}/shared/` | 専用のグラフ群・集計 API（GROUP BY 等）を持つ独立セクション → `insights/` |

### 置き場（list か detail か）は「どの画面の操作か」で決まる

`{op}` は `list/components/` か `detail/components/` の下に入る。

- 全ゴール横断の集計 → 一覧側 `goals/list/components/insights/`
- ゴール単体の集計 → 詳細側 `goals/detail/components/insights/`

---

## 6. データの流れ（全体を貫く一本の矢印）

```
api/(fetch)  →  hooks/(useQuery)  →  index.tsx(Container)  →  template.tsx  →  presenter.tsx  →  ui/
   通信            キャッシュ           状態を集約             配置          JSX 組み立て      末端部品
```

- データは常に **上から下へ props で流れる**（下から fetch しない）
- 状態を持つのは index.tsx だけ。template と presenter は「受け取って並べる/描く」だけ
- これにより「状態はどこ？ → index」「見た目はどこ？ → presenter」と**探す場所が一意**になる

---

## 7. 共通化の置き場（迷ったときのルール）

| 共通化の範囲 | 置き場 |
|---|---|
| **1画面の list/detail 両方**で使う型・部品・hook | `components/pages/{domain}/shared/` |
| **複数画面**で使う / Button・Input 等の汎用 UI | `src/shared/components/` |
| **fetch しない**横断ユーティリティ（日付・整形） | `src/shared/lib/` |
| API クライアント・DB・Auth の外部連携 | `src/external/` |

「2つ以上の画面から使われたら `shared/` に引き上げる」が判断基準。

---

## 8. ルーティングとの接続（薄い shell）

`src/pages/` 配下はルーティング専用で、中身は `components/pages/` を呼ぶだけ。

```tsx
// src/pages/(authenticated)/goals/index.tsx
import { GoalsListPage } from "@components/pages/goals/list";

export const GoalsListRoute = (): JSX.Element => <GoalsListPage />;
```

- ルートグループ `(authenticated)` / `(guest)` / `(onboarding)` / `(public)` で認証要件を分け、各グループの `_layout.tsx` がガード（loader）を持つ
- 旧 Next.js の `page.tsx` / `layout.tsx` / RSC（Server / Client Component の区別）・`"use client"` は**全廃**。すべて普通のクライアント React コンポーネント

詳細なルーティング構造・ルートガードは [screens.md](./screens.md) を参照。

---

## 9. まとめ：なぜこの形か

| 困りごと | この設計での答え |
|---|---|
| 「この画面どこ直す？」 | `components/pages/{domain}/` だけ見ればいい（凝集） |
| 「状態はどこで管理？」 | 必ず `index.tsx`（Container）に集約 |
| 「見た目だけ直したい」 | `presenter.tsx` / `ui/` だけ触る（state を気にしない） |
| 「テストしづらい」 | `api/`(純粋関数) と `presenter`(props→JSX) が分離済みで個別にテスト可 |
| 「型がズレる」 | OpenAPI から型生成、手書きしない |

要するに **「画面ごとに凝集し、1画面の中を 状態→配置→表示 の3層に割る」** のが核。

---

## 関連ドキュメント

- [architecture.md](./architecture.md) — ディレクトリ設計・レイヤー責務（正式定義）
- [coding-standards.md](./coding-standards.md) — 命名規則・コーディング規約
- [state-and-hooks.md](./state-and-hooks.md) — 状態管理・フック設計・楽観的更新
- [screens.md](./screens.md) — ルーティング構造・ルートガード・画面仕様
- [design-system.md](./design-system.md) — デザインシステム
