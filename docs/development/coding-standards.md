# コーディング規約

**更新日**: 2026-04-24

---

## 1. 命名規則

### ファイル・ディレクトリ


| 種別 | 命名規則 | 例 |
| --- | --- | --- |
| コンポーネントファイル | PascalCase | `TimerCard.tsx`, `GoalProgress.tsx` |
| features/ ディレクトリ | kebab-case | `timer/`, `goals/`, `reviews/` |
| フックファイル | camelCase（`use` プレフィックス） | `useTimer.ts`, `useGoals.ts` |
| ユーティリティ | camelCase | `formatTime.ts`, `apiClient.ts` |
| 型定義ファイル | PascalCase | `TimeEntry.ts` |
| 定数ファイル | kebab-case | `api-routes.ts` |
| App Router ページ | `page.tsx`（Next.js 規約） | `app/(app)/dashboard/page.tsx` |


### 変数・関数

```ts
// 変数・関数は camelCase
const taskList = []
const fetchTasks = async () => { ... }

// 真偽値は is / has / can プレフィックスをつける
const isLoading = false
const hasError = true
const canSubmit = formState.isValid
```

### 型・インターフェース

```ts
// PascalCase
type Task = {
  id: number
  title: string
  status: 'todo' | 'in_progress' | 'done'
}

// Props 型は ComponentName + Props
type TaskCardProps = {
  task: Task
  onComplete: (id: number) => void
}
```

### 定数

```ts
// SCREAMING_SNAKE_CASE
const MAX_TASK_COUNT = 100

// API_ROUTES のキーも SCREAMING_SNAKE_CASE
export const API_ROUTES = {
  GOALS: '/api/v1/goals',
  TASK: (id: number) => `/api/v1/tasks/${id}`,
} as const
```

### イベントハンドラ

```tsx
// 定義側は handle プレフィックス
const handleSubmit = () => { ... }
const handleDelete = (id: number) => { ... }
const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => { ... }

// Props として受け取る側は on プレフィックス
type Props = {
  onSubmit: () => void
  onDelete: (id: number) => void
}
```

---

## 2. コードスタイル

### アロー関数 + export const で統一

Client Components・フック・ユーティリティ関数はアロー関数で記述し、`export const` を使う。

```ts
// NG
export function fetchTasks() { ... }
export default function TimerCard() { ... }

// OK
export const fetchTasks = async (): Promise<Task[]> => { ... }
export const TimerCard = ({ timer }: TimerCardProps) => { ... }
```

App Router の `page.tsx` / `layout.tsx` は Next.js 規約に従い `export default function` を使う。

```tsx
// app/(app)/dashboard/page.tsx
export default async function DashboardPage() {
  return <div>...</div>;
}
```

### 型注釈

#### useState には必ず型パラメータをつける

`useState` には初期値から推論できる場合も含め、**常に型パラメータを明示する**。
`string` / `boolean` / `number` のような単純な型も省略しない。`Record` などの汎用型も容認する。

```ts
// NG: 型パラメータなし
const [task, setTask] = useState(null)
const [error, setError] = useState(null)
const [tasks, setTasks] = useState([])
const [isOpen, setIsOpen] = useState(false)
const [count, setCount] = useState(0)
const [name, setName] = useState("")

// OK: 常に型パラメータを明示する
const [task, setTask] = useState<Task | null>(null)
const [error, setError] = useState<string | null>(null)
const [tasks, setTasks] = useState<Task[]>([])
const [isOpen, setIsOpen] = useState<boolean>(false)
const [count, setCount] = useState<number>(0)
const [name, setName] = useState<string>("")

// OK: Record など汎用型も容認する
const [form, setForm] = useState<Record<string, string>>({})
```

#### 関数・フックの戻り値型を明示する

関数の戻り値型は必ず明示する。TypeScript が推論できる場合でも、意図をコードで示す。

```ts
// NG: 戻り値型なし
export const fetchTasks = async (goalId: number) => {
  // ...
}

// NG: フックの戻り値型なし
export const useFetchTasks = (goalId: number) => {
  const [tasks, setTasks] = useState<Task[]>([])
  return { tasks }
}

// OK: API 関数は必ず Promise<T> を明示する
export const fetchTasks = async (goalId: number): Promise<Task[]> => {
  // ...
}

// OK: カスタムフックは戻り値の型エイリアスを定義して明示する
type UseFetchTasksReturn = {
  tasks: Task[]
  isLoading: boolean
  error: string | null
  refresh: () => void
}

export const useFetchTasks = (goalId: number): UseFetchTasksReturn => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(() => { /* ... */ }, [])
  return { tasks, isLoading, error, refresh }
}

// OK: イベントハンドラも戻り値型を明示する
const handleSubmit = (): void => {
  // ...
}

const handleDelete = async (id: number): Promise<void> => {
  // ...
}
```

#### その他の型注釈ルール

```ts
// 推論できる単純な型は省略可（boolean / number / string のリテラル代入）
const MAX_COUNT = 100   // number と推論されるので省略可
const isActive = false  // boolean と推論されるので省略可

// any は使用禁止。unknown を使う
const parseResponse = (data: unknown): Task => {
  // ...
}
```

### オブジェクト・配列

```ts
// 末尾カンマをつける（差分が見やすくなる）
const task = {
  id: 1,
  title: '週次レポートを作成する',
  priority: 'high',
}
```

### ドメイン定数の使用（マジックナンバー排除）

ステータス・カラーコード・設定値・D&D ID などの **ドメイン値はハードコードしない**。
`constants/` または `features/{domain}/constants.ts` に `as const` で定義し、インポートして使用する。

#### 定数化すべきもの

| 種別 | 例 | 定数名の例 |
|------|-----|-----------|
| ステータス文字列 | `"todo"`, `"done"`, `"in_progress"` | `TASK_STATUS.TODO` |
| ドロップゾーン ID | `"col:today"`, `"day:"` | `DROP_ID.TODAY`, `DROP_ID.dayPrefix` |
| デフォルトカラー | `"#94a3b8"` | `DEFAULT_GOAL_COLOR` |
| UI 設定値（数値） | センサーの distance / delay | `DRAG_SENSOR.POINTER_DISTANCE` |
| ビジネスロジック値 | 表示日数 `3` | `DASHBOARD.FUTURE_DAYS` |
| ラベルマップ | 曜日の日英名 | `DAY_LABELS_EN`, `DAY_LABELS_JA` |

#### 定数化しないもの（過剰な抽象化を避ける）

| 種別 | 理由 |
|------|------|
| Tailwind CSS クラス名 | CSS 設計の範疇 |
| SVG パスデータ | UI コンポーネントの内部詳細 |
| `setHours(0, 0, 0, 0)` | 標準的な JS パターン |
| `padStart(2, "0")` | 標準的なフォーマットパターン |
| `getMonth() + 1` | JS Date API の仕様 |
| スケルトンのカード数 | レイアウト固有の値 |
| TypeScript 型リテラルで保護された値 | 型チェックで安全性が担保済み |

#### コード例

```ts
// NG: マジックナンバー・文字列リテラルのハードコード
const isDone = task.status === "done";
const goalColor = task.goal?.color ?? "#94a3b8";
const date = task.scheduledDate?.slice(0, 10);
useSensor(PointerSensor, { activationConstraint: { distance: 5 } });

// OK: 定数・ユーティリティを使用
import { TASK_STATUS, DEFAULT_GOAL_COLOR, DRAG_SENSOR, extractDateStr } from "../constants";

const isDone = task.status === TASK_STATUS.DONE;
const goalColor = task.goal?.color ?? DEFAULT_GOAL_COLOR;
const date = extractDateStr(task.scheduledDate);
useSensor(PointerSensor, { activationConstraint: { distance: DRAG_SENSOR.POINTER_DISTANCE } });
```

#### 定数ファイルの配置ルール

| スコープ | 配置先 | 例 |
|---------|--------|-----|
| アプリ全体で共通 | `src/constants/` | `api-routes.ts` |
| feature 内で閉じる | `src/features/{domain}/constants.ts` | `features/dashboard/constants.ts` |

繰り返し使われるパターン（`.slice(0, 10)` で日付抽出など）は、定数ファイル内にユーティリティ関数として定義してよい。

### import の順序

ESLint の `import/order` ルールで自動整列される。手で並べる必要はないが、ルールは以下のとおり。

1. 外部ライブラリ（`react` / `lucide-react` など）
2. 内部モジュール（`@/` エイリアス）
3. 相対パス（`./` / `../`）
4. 型 import（`import type`）

各グループの間は **1 行空ける**。同一グループ内はアルファベット順。
型 import は `import type { ... }` で分離して最後にまとめる。

```tsx
// 1. 外部ライブラリ
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

// 2. 内部モジュール（@/ から）
import { Button } from "@/components/ui/Button";
import { useTimer } from "@/features/timer/hooks/useTimer";

// 3. 相対パス
import { TimerDisplay } from "./TimerDisplay";

// 4. 型 import
import type { TimeEntry } from "@/types/models";
```

### コンポーネント内部の記述順序

React コンポーネント / カスタムフック内は **常に以下の順序で記述する**。
Hook 順序違反を防ぎ、読み手が上から順に「状態 → 派生値 → 副作用 → 操作 → 出力」を追えるようにするため。

```tsx
export const Foo = ({ propA, propB }: Props) => {
  // 1. useState / useRef / useContext など状態系 Hook
  const [open, setOpen] = useState<boolean>(false);

  // 2. カスタムフック呼び出し
  const { data, isLoading } = useFetchFoo();
  const { create } = useCreateFoo(handleSuccess);

  // 3. 派生値（props と state から計算できるもの）
  //    useMemo を使うほど重くない計算はそのまま const で書いてよい
  const filtered = data.filter((t) => t.done);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  // 4. useEffect（副作用）
  useEffect(() => {
    // ...
  }, [open]);

  // 5. イベントハンドラ（handle〜）
  const handleClose = (): void => {
    setOpen(false);
  };

  // 6. 早期 return（ガード節）
  if (!data) return null;

  // 7. JSX return
  return <div>{/* ... */}</div>;
};
```

#### ルール詳細

| # | ルール | 理由 |
|---|--------|------|
| 1 | Hook は必ず最上部、条件分岐より前に記述する | React の Rules of Hooks |
| 2 | 早期 return（ガード節）は全 Hook の後、JSX の直前に置く | Hook 呼び出し順序を安定させるため |
| 3 | 派生値の `const` は `useEffect` より前に書く | effect で参照できるようにするため |
| 4 | イベントハンドラは `useEffect` の後に書く | 「状態 → 副作用 → 操作」の読み順を統一 |
| 5 | **JSX を変数に代入しない**（`const header = (<>...</>)` 禁止） | 可読性が低下する。サブコンポーネントに切り出す |
| 6 | ヘルパー純粋関数はコンポーネント外 or 別ファイルに定義 | 毎レンダー再生成を防ぐ |
| 7 | `type Props` はコンポーネント定義の直前に置く | コンポーネントと型の距離を近くする |

---

## 3. コメント・ドキュメント

```ts
// コメントは日本語で記述する
// 「何をしているか」ではなく「なぜそうしているか」を書く

// NG（コードを読めばわかる）
// tasks を filter する
const activeTasks = tasks.filter((t) => t.status !== 'done')

// OK（意図を説明する）
// 完了済みタスクはホーム画面のアクティブセクションに含めない（別セクションで表示するため）
const activeTasks = tasks.filter((t) => t.status !== 'done')
```

### API 関数のコメント（JSDoc）

`api/` 配下の関数には `/** */` 形式の JSDoc コメントを付ける。
引数がある場合は `@param`、戻り値がある場合は `@returns` を記述する。

```ts
/**
 * 指定ゴールのタスク一覧を取得する。
 * @param goalId - 対象ゴールの ID
 * @returns Task の配列
 */
export const fetchTasks = async (goalId: number): Promise<Task[]> => {
  // ...
}

/**
 * タスクを更新する。
 * @param id - 更新対象のタスク ID
 * @param input - 更新するフィールド（部分更新可）
 */
export const updateTask = async (id: number, input: TaskUpdateInput): Promise<void> => {
  // ...
}
```

### テストのコメント（JSDoc）

テストケースには `/** */` 形式で「何を確認するか」を記述する。
正常系・異常系の区別と、確認するポイントをリストアップする。

```ts
describe("useFetchTasks", () => {
  /**
   * 正常系：API が正常にレスポンスを返すケース
   * - isLoading が true → false に変化すること
   * - tasks にデータがセットされること
   */
  it("タスク一覧を取得して tasks にセットする", async () => {
    // ...
  })
})
```

### レスポンシブ分岐コメント

PC とモバイルでレイアウトが異なるコンポーネントでは、**分岐の境界にコメントを必ず記述する**。
`sm:hidden` / `hidden sm:flex` などで表示を切り替えている箇所が対象。

対になるコメントで「モバイル側」「デスクトップ側」を明示する。

```tsx
{/* ── モバイル: ボトムシート ── */}
<div className="sm:hidden">
  {/* ... */}
</div>

{/* ── デスクトップ: サイドドロワー ── */}
<div className="hidden sm:flex">
  {/* ... */}
</div>
```

#### ルール

| ケース | コメント形式 | 例 |
|--------|------------|-----|
| 表示要素が完全に分岐する場合 | `{/* モバイル: ○○ */}` / `{/* デスクトップ: ○○ */}` | プルダウン ↔ タブボタン |
| レイアウト方向が変わる場合 | `{/* モバイル: 縦並び / デスクトップ: 横並び */}` | `flex-col sm:flex-row` |
| 1箇所だけモバイル非表示の場合 | `{/* デスクトップのみ表示 */}` | `hidden sm:block` |

#### よくあるパターン

```tsx
// パターン1: フィルターの分岐（プルダウン ↔ タブ）
{/* モバイル: プルダウン */}
<div className="relative sm:hidden">
  <select>...</select>
</div>

{/* デスクトップ: タブボタン */}
<div className="hidden sm:flex">
  {filters.map(...)}
</div>

// パターン2: ドロワーの分岐（ボトムシート ↔ サイドドロワー）
{/* ── モバイル: ボトムシート ── */}
<div className="sm:hidden">...</div>

{/* ── デスクトップ: サイドドロワー ── */}
<div className="hidden sm:flex">...</div>

// パターン3: アクションボタンの分岐（メニュー ↔ hover表示）
{/* デスクトップ: hover で表示 */}
<div className="hidden sm:flex opacity-0 group-hover:opacity-100">...</div>

{/* モバイル: メニューボタン常時表示 */}
<div className="sm:hidden">...</div>
```

### TODO / FIXME コメント

```ts
// TODO: ページネーション未対応。タスクが増えたら対応する
// FIXME: エラー時にトースト表示が二重になるケースがある
```

---

## 4. Prettier / ESLint 設定

- `printWidth`: 100
- 引用符: ダブルクォート（`"` ）
- セミコロン: あり
- 末尾カンマ: `"all"`

コードを書いたら必ず lint を実行する。

```bash
npm run lint
```

