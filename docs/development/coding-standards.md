# コーディング規約

**更新日**: 2026-05-31
**対象スタック**: TypeScript + Vite / React Router v7 + Hono + Drizzle + Valibot

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) でも **命名規則・型注釈・コメント方針・条件分岐の可読性ルールはそのまま維持**する。フレームワーク固有の記述（Next.js の `page.tsx` / RSC テンプレート / API Route / Zod DTO）だけを新スタック（React Router / Hono / Valibot / Drizzle）向けに置き換える。詳細は以下を参照。

- データ取得・フック: [state-and-hooks.md](./state-and-hooks.md)
- ルーティング: [screens.md](./screens.md)
- DB / Drizzle 命名: [drizzle-conventions.md](./drizzle-conventions.md)
- API / OpenAPI: [api-routes.md](./api-routes.md) / [openapi-workflow.md](./openapi-workflow.md)

---

## 1. 命名規則

### ファイル・ディレクトリ


| 種別 | 命名規則 | 例 |
| --- | --- | --- |
| コンポーネントファイル（部品 / ui） | PascalCase | `TimerCard.tsx`, `GoalProgress.tsx` |
| 画面実装の3ファイル | 小文字固定 | `index.tsx`, `template.tsx`, `presenter.tsx` |
| components/pages/ ドメインディレクトリ | kebab-case | `timer/`, `goals/`, `reviews/` |
| フックファイル | camelCase（`use` プレフィックス） | `useGetGoals.ts`, `useCreateGoal.ts` |
| ユーティリティ | camelCase | `formatTime.ts`, `apiClient.ts` |
| 型定義ファイル | PascalCase | `TimeEntry.ts` |
| 定数ファイル | kebab-case | `query-keys.ts` |
| ルート要素（React Router） | PascalCase + `Page` | `TasksPage.tsx` |
| Hono ルートファイル | kebab-case（リソース名） | `server/routes/goals.ts` |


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

// ステータス等のドメイン定数も SCREAMING_SNAKE_CASE のキーで定義する
export const TASK_STATUS = {
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
} as const
```

> API パスは手書き定数（旧 `API_ROUTES`）を持たず、OpenAPI 仕様から生成した型を openapi-fetch に渡して扱う（[state-and-hooks.md](./state-and-hooks.md) 参照）。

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

### 意図が伝わる命名（Intention-Revealing Names）

変数名・関数名は **「何をしているか」ではなく「なぜそうしているか・どんな意味があるか」** が伝わる名前をつける。
後から読み返した時に、コードを追わなくても名前だけで処理の意図が理解できることを目指す。

#### 原則

| # | 原則 | 説明 |
|---|------|------|
| 1 | **主語・目的語を省略しない** | `isActive` → 何がアクティブ？ `isTimerRunning` なら一目で分かる |
| 2 | **ドメイン用語を使う** | `data` → `pomodoroEntries`、`items` → `pendingTasks` |
| 3 | **条件式には「判定の意図」を名前にする** | `flag` → `hasUnsavedChanges`、`check` → `isNotificationPermitted` |
| 4 | **動詞は具体的に** | `handle` → `transitionToIdle`、`process` → `recordCompletedSession` |
| 5 | **略語を避ける** | `cb` → `onComplete`、`idx` → `taskIndex`、`prev` は React の慣習で許容 |
| 6 | **否定形を避ける** | `!isNotDisabled` のような二重否定は禁止。肯定形で書く |

#### 真偽値の命名パターン

真偽値は `is / has / can` プレフィックスをつけるが、**何の状態かを必ず明示する**。

```typescript
// NG: 主語や対象が不明
const isActive = state.status !== POMODORO_STATUS.IDLE && !isPaused;
const canNotify = !isRestored && !notificationFiredRef.current;
const flag = response.ok;

// OK: 名前だけで意図が伝わる
const isTimerRunning = state.status !== POMODORO_STATUS.IDLE && !isPaused;
const canSendCompletionNotification = !isRestored && !notificationFiredRef.current;
const isResponseSuccessful = response.ok;
```

#### 関数の命名パターン

| パターン | 用途 | 例 |
|---------|------|-----|
| `動詞 + 目的語` | 一般的なアクション | `createTimeEntry`, `deleteSchedule` |
| `try + 動詞` | 失敗する可能性がある処理 | `tryAcquireNotificationLock` |
| `on + イベント名` | イベントハンドラ（props） | `onSessionComplete` |
| `handle + イベント名` | イベントハンドラ（定義側） | `handleTimerZeroReached` |
| `is/has/can + 状態` | 述語関数（boolean を返す） | `isNotificationSkipped`, `hasReachedZero` |
| `build/create + 名詞` | オブジェクト生成 | `buildCompletedState` |
| `parse/format + 名詞` | 変換処理 | `parseStorageEvent`, `formatDuration` |
| `validate + 名詞` | バリデーション | `validateTaskInput` |

#### 述語関数（条件を関数化した場合）の命名

複合条件を関数に切り出す場合、**「何を判定しているか」を動詞で始める**。

```typescript
// NG: 曖昧な名前
const check = () => { ... };
const isOk = () => { ... };

// OK: 判定内容が名前から分かる
const isNotificationPermittedAndAvailable = (): boolean => {
  if (!notificationEnabled) return false;
  if (typeof Notification === "undefined") return false;
  return Notification.permission === "granted";
};

const canShowCompletionModal = (): boolean => {
  if (state.status !== POMODORO_STATUS.WORKING) return false;
  if (state.timeRemaining !== 0) return false;
  if (showCompletionModal) return false;
  return isHydrated;
};
```

#### コンポーネント内のローカル変数

JSX で使う派生値には、**表示内容が想像できる名前** をつける。

```typescript
// NG: 何の判定か不明
const isAlmostDone = isBreak && state.timeRemaining <= 30 && state.timeRemaining > 0;

// OK: 表示内容と結びつく名前
const isBreakEndingSoon = isBreak && state.timeRemaining <= 30 && state.timeRemaining > 0;
```

#### 避けるべき命名

| 避けるべきパターン | 理由 | 改善例 |
|-------------------|------|--------|
| `data`, `info`, `item`, `value` | 中身が分からない | `taskList`, `userProfile` |
| `temp`, `tmp`, `result` | 一時変数でも意図を示す | `filteredTasks`, `parsedState` |
| `flag`, `status`（boolean に使う場合） | 何のフラグ/ステータスか不明 | `isFormDirty`, `hasValidationError` |
| `handle` 単体 | 何を handle するか不明 | `handleBreakComplete` |
| `Manager`, `Processor`, `Helper` | 責務が曖昧になる | 具体的な動詞で命名 |
| `utils`, `misc` | 何でも入る袋になる | 機能ごとにファイル分割 |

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

SPA（Vite + React Router）には Server Component / `page.tsx` 規約がないため、**ルート要素・コンポーネント・フック・ユーティリティはすべてアロー関数 + `export const`** で統一する。Hono のルートも同様にアロー関数で書く。

```tsx
// src/pages/(authenticated)/tasks.tsx — ルート shell（router.tsx の element で参照）
import { TasksPage } from "@components/pages/tasks/list";

export const TasksRoute = (): React.ReactElement => {
  return <TasksPage />;
};
```

```ts
// server/routes/goals.ts — Hono ルート
import { Hono } from "hono";

const app = new Hono<AppEnv>();
app.get("/", async (c) => c.json({ data: await listGoals(c.get("db"), c.get("userId")) }));
export default app;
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
`constants/` または `components/pages/{domain}/shared/constants.ts` に `as const` で定義し、インポートして使用する。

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
| アプリ全体で共通 | `src/constants/` | `query-keys.ts` |
| 画面（domain）内で閉じる | `src/components/pages/{domain}/shared/constants.ts` | `components/pages/tasks/shared/constants.ts` |

繰り返し使われるパターン（`.slice(0, 10)` で日付抽出など）は、定数ファイル内にユーティリティ関数として定義してよい。

### import の順序

以下の規約に従って手で並べる（ESLint は撤去済み）。

1. 外部ライブラリ（`react` / `react-icons` など）
2. 内部モジュール（`@/` エイリアス）
3. 相対パス（`./` / `../`）
4. 型 import（`import type`）

各グループの間は **1 行空ける**。同一グループ内はアルファベット順。
型 import は `import type { ... }` で分離して最後にまとめる。

```tsx
// 1. 外部ライブラリ
import { valibotResolver } from "@hookform/resolvers/valibot";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

// 2. 内部モジュール（@ エイリアスから）
import { Button } from "@shared/components/ui/Button";
import { useGetGoals } from "@components/pages/goals/list/components/list/hooks/useGetGoals";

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

### コメントを書く基準

コメントは日本語で記述する。
**「何をしているか」ではなく「なぜそうしているか」** を書く。

#### 書くべきコメント

| 種類 | 例 | 理由 |
|------|-----|------|
| **なぜその処理が必要か（意図・背景）** | `// 同期するとモーダル＋花吹雪が再トリガーされるため` | コードだけでは意図が読めない |
| **ビジネスルール・仕様上の制約** | `// 5分未満はデフォルトで記録しない` | 仕様の根拠を残す |
| **罠・落とし穴の回避理由** | `// autoRecord 後に state がリセットされるため、マウント時のタスク名を保持` | 知らないとバグを踏む |
| **外部仕様への依存** | `// Autoplay 制限でブロックされた場合は無視` | ブラウザの制約を説明 |

#### 書かないコメント

| 種類 | NG 例 | 理由 |
|------|-------|------|
| **関数名・変数名で分かること** | `// 集中度を後から PATCH` → 関数名 `updateFocusLevel` で自明 | 名前が意図を伝えている |
| **ガード節の説明** | `// 二重記録防止` / `// 既に取得済みなら何もしない` | `if (autoRecordedEntryIdRef.current) return;` で自明 |
| **React の標準パターン** | `// アンマウント時に解放` / `// 状態変更の永続化` | return cleanup / useEffect の慣習 |
| **型や構造から明らかなこと（短いファイル）** | `// ── State ──`（useState が2〜3個のファイル） | useState / useRef で自明。ただし 100行以上のファイルで State が多数ある場合は `// ── State: タイマーの状態・UI表示制御 ──` のように目的を添えて書いてよい |

```ts
// NG（コードを読めばわかる）
// tasks を filter する
const activeTasks = tasks.filter((t) => t.status !== 'done')

// OK（意図を説明する）
// 完了済みタスクはホーム画面のアクティブセクションに含めない（別セクションで表示するため）
const activeTasks = tasks.filter((t) => t.status !== 'done')
```

### ファイルヘッダーコメント

フック・ライブラリファイルの先頭には、**そのファイルの責務・処理フロー・設計上の注意点** を記述する。
後から読み返した時に、コードを1行ずつ読まなくてもファイル全体の役割と処理の流れが把握できることを目指す。

#### 記述レベルの使い分け

| 複雑度 | ヘッダーの書き方 | 対象例 |
|--------|----------------|--------|
| **高（非同期・タブ間連携・複数の副作用が絡む）** | 責務 + 処理フロー + 分岐 + 設計上の注意点 | `usePomodoroInterval`, `usePomodoroHydration`, `PomodoroProvider` |
| **中（複数の関数が連携する）** | 責務 + 箇条書きで機能を列挙 | `usePomodoroNotification`, `usePomodoroSession`, `useWakeLock` |
| **低（単純なCRUD・ユーティリティ）** | 責務を1行で | `useGetGoals`, `formatDuration` |

#### 複雑なファイルの例

```ts
// ────────────────────────────────────────
// usePomodoroInterval — 1秒ごとのカウントダウンとゼロ到達時の遷移処理
//
// 処理フロー:
//   1. setInterval 内で setState(decrementTime) を毎秒実行
//   2. setState updater 内でゼロ到達を検知 → pendingZeroRef にフラグを立てる
//      （setState updater 内で副作用を実行しないため、フラグで外に伝える）
//   3. setInterval のコールバック後半で pendingZeroRef を確認し、
//      handleTimerZeroReached() で通知・自動記録・モーダル表示を実行
//
// ゼロ到達時の分岐:
//   - WORKING → onWorkingComplete: 完了モーダル + 通知 + 自動記録
//   - BREAK   → onBreakComplete: 通知 + toast + IDLE へ遷移
//
// 重複防止: タブ間ロック（localStorage）で通知・自動記録の重複を防止
// ハイドレーション復元: 復元時のゼロは通知をスキップし、モーダルのみ表示する
// ────────────────────────────────────────
```

#### シンプルなファイルの例

```ts
// useGetGoals — ゴール一覧の取得と状態管理
```

### セクション区切りコメント

ファイル内の大きなブロック（ライフサイクルのフェーズ、関数グループなど）の区切りに使う。
長いファイル（100行以上）では、読み手がどのセクションにいるかを素早く把握できるようにする。

#### 使い方

```ts
// ── 開始 ──
// ── 一時停止 / 再開 ──
// ── 中断 ──

// ── 純粋関数: タイマーの状態判定・更新 ──
// ── 通知を1回だけ発火する ──
// ── 作業完了時の処理 ──
// ── メインのインターバル処理 ──
```

#### 関数の役割コメント

複雑な処理を担う関数には、セクション区切りと合わせて **その関数が何をするか** を1〜2行で説明する。

```ts
// ── 作業完了時の処理 ──
// 完了モーダル表示 → 通知発火 → セッション自動記録 の順で実行
const onWorkingComplete = (...) => { ... };
```

**基準**: 50行未満の単純なファイルでは不要。100行以上のファイルや、複数の関数が連携する場合は積極的に使う。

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

### 条件分岐の可読性ルール

条件分岐は「上から順に読んで意図が分かる」状態を目指す。

#### ルール1: 複合条件は述語関数か名前付き変数に切り出す

`&&` / `||` が **3つ以上** 連なる場合、または **同じ条件パターンが2箇所以上** で登場する場合は、述語関数か名前付き変数に切り出す。

```typescript
// ── NG: 条件の意図が読み取れない ──
if (
  notificationEnabled &&
  typeof Notification !== "undefined" &&
  Notification.permission === "granted"
) {
  new Notification(title, { body });
}

// ── OK 案A: 述語関数（ガード節でフラットに書ける） ──
const isDesktopNotificationAvailable = (): boolean => {
  if (!notificationEnabled) return false;
  if (typeof Notification === "undefined") return false;
  return Notification.permission === "granted";
};

if (isDesktopNotificationAvailable()) {
  new Notification(title, { body });
}

// ── OK 案B: 名前付き変数（再利用しない場合） ──
const isDesktopNotificationAvailable =
  notificationEnabled &&
  typeof Notification !== "undefined" &&
  Notification.permission === "granted";

if (isDesktopNotificationAvailable) {
  new Notification(title, { body });
}
```

**使い分け**:
- 内部にガード節（early return）を使いたい場合 → 述語関数
- 単純な `&&` / `||` の組み合わせで1箇所だけ → 名前付き変数
- 2箇所以上で同じ条件を使う場合 → 述語関数（必須）

#### ルール2: else if を使わず if + return でフラット化する

`else if` は原則使わない。`if + return`（早期リターン）でフラット化する。
1つの if ブロック内が **10行を超える** 場合は関数に切り出す。

```typescript
// ── NG: else if のネスト ──
const handleZeroReached = (status, isRestored) => {
  if (status === POMODORO_STATUS.WORKING) {
    // 20行のロジック...
    if (canNotify) {
      // さらにネスト...
    }
  } else if (status === POMODORO_STATUS.BREAK) {
    // 15行のロジック...
  }
};

// ── OK: ステータスごとに関数分割 + early return ──
const onWorkingComplete = (taskId, sessionCount, isRestored) => {
  showCompletionModal(isRestored);
  notifyIfEligible(isRestored, NOTIFICATION_TYPE.WORKING_COMPLETE);
  recordSessionIfEligible(taskId, sessionCount);
};

const onBreakComplete = (isRestored) => {
  notifyIfEligible(isRestored, NOTIFICATION_TYPE.BREAK_COMPLETE);
  transitionToIdle();
};

const handleZeroReached = (status, taskId, sessionCount, isRestored) => {
  if (status === POMODORO_STATUS.WORKING) {
    onWorkingComplete(taskId, sessionCount, isRestored);
    return;
  }
  if (status === POMODORO_STATUS.BREAK) {
    onBreakComplete(isRestored);
    return;
  }
};
```

**内部関数の命名**: 分割した関数は **「何をするか」を動詞で始める**。
`handleXxx` のような曖昧な名前ではなく、`notifyIfEligible`、`recordSessionIfEligible`、`transitionToIdle` のように具体的に書く。

#### ルール3: JSX の三項演算子ネストは1段まで

三項演算子のネストは **1段まで**。2段以上になったら変数かコンポーネントに切り出す。

```tsx
// ── NG: 2段ネスト ──
{isBreak ? (
  <span>休憩</span>
) : state.taskTitle ? (
  <span>{state.taskTitle}</span>
) : null}

// ── OK 案A: 変数に切り出す（単純なテキスト分岐） ──
const timerLabel = isBreak ? "休憩" : state.taskTitle || null;

{timerLabel && <span className="...">{timerLabel}</span>}

// ── OK 案B: ヘルパーコンポーネントに切り出す（JSX構造が異なる場合） ──
const StatusMessage = (): React.ReactElement => {
  if (isBreak) {
    return <p>{isBreakEndingSoon ? "もうすぐ作業再開です" : "ちょっと休憩"}</p>;
  }
  if (isPaused) {
    return <p>中断中...</p>;
  }
  return <p><span ref={workMessageRef} /></p>;
};

// JSX側はスッキリ
<StatusMessage />
```

#### ルール4: ガード節は関数の先頭にまとめる

関数の先頭でガード条件をチェックし、本題のロジックはインデントなしで書く。

```typescript
// ── NG: ガード条件が本題に混ざる ──
const recordSessionIfEligible = (taskId, sessionCount) => {
  if (!autoRecordFiredRef.current && acquireAutoRecordLock()) {
    autoRecordFiredRef.current = true;
    if (taskId) {
      autoRecordRef.current(taskId, sessionCount).catch(() => {
        toast.error("保存に失敗しました");
      });
    }
  }
};

// ── OK: ガード → 本題の順でフラットに ──
const recordSessionIfEligible = (taskId: string | null, sessionCount: number): void => {
  if (!taskId) return;
  if (autoRecordFiredRef.current) return;
  if (!acquireAutoRecordLock()) return;

  autoRecordFiredRef.current = true;
  autoRecordRef.current(taskId, sessionCount).catch(() => {
    toast.error("保存に失敗しました");
  });
};
```

#### まとめ

| # | ルール | 適用基準 |
|---|--------|---------|
| 1 | 複合条件は述語関数か名前付き変数に切り出す | `&&`/`||` が3つ以上、または2箇所以上で重複 |
| 2 | `else if` を使わず `if + return` でフラット化 | 1ブロック10行超、またはネスト2段以上 |
| 3 | JSX の三項演算子ネストは1段まで | ネスト2段以上で変数かコンポーネントに切り出す |
| 4 | ガード節は関数の先頭にまとめる | ガード条件が本題のロジックに混ざっている場合 |

---

### TODO / FIXME コメント

```ts
// TODO: ページネーション未対応。タスクが増えたら対応する
// FIXME: エラー時にトースト表示が二重になるケースがある
```

---

## 4. Prettier 設定

- `printWidth`: 100
- 引用符: ダブルクォート（`"` ）
- セミコロン: あり
- 末尾カンマ: `"all"`

コードを書いたら必ず整形・チェックを実行する（ESLint は撤去済み。整形は Prettier のみ）。

```bash
npm run lint         # 整形（自動修正あり）
npm run lint:check   # チェックのみ（CI と同じ）
```

---

## 5. index / template / presenter パターン

### 構造

画面（domain × list/detail）ごとに、状態（index）・配置（template）・表示（presenter）を 3 ファイルに分離する。

```
components/pages/{domain}/{list|detail}/
├── index.tsx                  # Container: hooks を呼び template に props を渡す
├── template.tsx               # Layout: presenter + modal を配置（React.memo）
└── components/{op}/           # 操作（list/create/update/delete）
    ├── presenter.tsx          #   UI 組み立て（ui/ を集約）
    ├── ui/                    #   表示部品（PascalCase）
    ├── hooks/                 #   useQuery / useMutation
    └── api/                   #   openapi-fetch ラッパー
```

描画ネストは `index.tsx > template.tsx > presenter.tsx > ui/`。単一 presenter で済む簡素な画面は template を省略し、index が直接 presenter を描画してよい。

### export 名の規約

ファイル名は小文字固定（`index.tsx` / `template.tsx` / `presenter.tsx`）。**export するコンポーネント名に役割を表す接尾辞を付ける**（アロー関数 + `export const`）。名前で「どの層か」が判別できるようにする。

| ファイル | export 名 | 例 |
|---|---|---|
| `index.tsx` | `〇〇Page` | `GoalsListPage` |
| `template.tsx` | `〇〇Template` | `GoalsListTemplate` |
| `presenter.tsx` | `〇〇Presenter` | `GoalsListPresenter`（操作ごとに 1 つ） |

### list/detail での適用

一覧と詳細を持つ domain（goals, reviews）は `list/` と `detail/` を画面の大元として分け、それぞれに index/template/components を持つ。
単一画面の domain（tasks, settings 等）は `list/` 相当 1 つ（またはドメイン直下）でよい。

### index.tsx（Container）の責務

- 画面の hooks（query / mutation / UI 状態）を呼び出す
- `template` への props 渡し
- **含まないもの**: JSX の組み立て（template / presenter へ委譲）、直接の fetch

```tsx
// components/pages/goals/list/index.tsx
export const GoalsListPage = (): React.ReactElement => {
  const getGoals = useGetGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();

  return (
    <GoalsListTemplate
      useGetGoals={getGoals}
      useCreateGoal={createGoal}
      useDeleteGoal={deleteGoal}
    />
  );
};
```

> SPA のため `"use client"` ディレクティブは不要（Server / Client コンポーネントの区別がない）。

### template.tsx（Layout）の責務

- props（hooks）を受け取り、presenter と modal を配置する
- `React.memo` でラップする
- **含まないもの**: hook 呼び出し、データ取得

```tsx
// components/pages/goals/list/template.tsx
type GoalsListTemplateProps = {
  useGetGoals: UseGetGoals;
  useCreateGoal: UseCreateGoal;
  useDeleteGoal: UseDeleteGoal;
};

export const GoalsListTemplate = React.memo((props: GoalsListTemplateProps): React.ReactElement => {
  const { useGetGoals, useCreateGoal, useDeleteGoal } = props;
  return (
    <PageContainer>
      <GoalsListPresenter useGetGoals={useGetGoals} useDeleteGoal={useDeleteGoal} />
      <CreateGoalModal useCreateGoal={useCreateGoal} />
      <DeleteGoalDialog useDeleteGoal={useDeleteGoal} />
    </PageContainer>
  );
});
```

### presenter.tsx（UI 組み立て）の責務

- props を受け取り、`ui/` の部品を集約して JSX を描画する
- 操作（list/create/update/delete）ごとに 1 つ
- **含まないもの**: データ取得（hooks から props で受ける）。最小限のローカル UI 状態（フィルタの一時値等）のみ許容

```tsx
// components/pages/goals/list/components/list/presenter.tsx
type GoalsListPresenterProps = {
  useGetGoals: UseGetGoals;
  useDeleteGoal: UseDeleteGoal;
};

export const GoalsListPresenter = ({ useGetGoals, useDeleteGoal }: GoalsListPresenterProps): React.ReactElement => {
  const { data: goals, isPending } = useGetGoals;
  const { openDeleteDialog } = useDeleteGoal;

  if (isPending) return <GoalListSkeleton />;
  return <GoalTable goals={goals ?? []} onDelete={openDeleteDialog} />;
};
```

---

## 6. hooks の設計

データ取得・更新は **TanStack Query + openapi-fetch** を使う。自前の `useState + useEffect + fetch` は書かない。詳細なパターン（楽観的更新・hook 化の判断基準）は [state-and-hooks.md](./state-and-hooks.md) を参照。ここでは命名・配置と最小形のみ示す。

### ディレクトリ構成と命名規則

操作（`components/{op}/`）配下に `api/` と `hooks/` を凝集する。query / mutation はサブフォルダで分けず `hooks/` 直下に置く。

| ディレクトリ | ファイル命名 | 関数命名 |
|------------|-----------|---------|
| `{op}/api/`（openapi-fetch ラッパー / 純粋関数） | `{resource}.ts` | `fetch{Resource}` / `create{Resource}` 等 |
| `{op}/hooks/`（取得） | `useGet{Resource}.ts` | `useGet{Resource}` |
| `{op}/hooks/`（更新） | `useCreate{Resource}.ts` 等 | `useCreate{Resource}` 等 |

### query hook パターン（useQuery を薄くラップ）

```ts
// components/pages/goals/list/components/list/hooks/useGetGoals.ts
import { useQuery } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { fetchGoals } from "../api/goals";

export const useGetGoals = (status?: "active" | "archived") =>
  useQuery({
    queryKey: goalKeys.list({ status }),
    queryFn: () => fetchGoals(status),
  });
```

> `queryKey` は文字列直書きせず Factory（`{domain}Keys`）経由で指定する。詳細は [state-and-hooks.md](./state-and-hooks.md) §2.4。

### mutation hook パターン（useMutation）

```ts
// components/pages/goals/list/components/create/hooks/useCreateGoal.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { goalKeys } from "@/components/pages/goals/shared/queryKeys";

import { createGoal } from "../api/goals";

export const useCreateGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGoal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.lists() }),
  });
};
```

> 単純な fetch だけの mutation は hook 化せず、`api/` の純粋関数を Container から直接呼ぶ。state（楽観的更新の locking・ロールバック等）が必要なときだけ hook 化する。

---

## 7. DTO（Data Transfer Object）

### 配置

```
external/dto/
├── auth/auth.dto.ts
├── goal/goal.dto.ts
├── task/task.dto.ts
├── time-entry/time-entry.dto.ts
├── settings/settings.dto.ts
└── weekly-review/weekly-review.dto.ts
```

### 役割

- **Valibot** スキーマ + 入出力型を定義する（サーバーの入力検証）
- Hono ルートで `@hono/valibot-validator` 経由で検証に使用する
- フォーム / mutation で入力型として参照する

```ts
import * as v from "valibot";

export const createGoalSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1), v.maxLength(100)),
  description: v.optional(v.pipe(v.string(), v.maxLength(500))),
});

export type CreateGoalInput = v.InferInput<typeof createGoalSchema>;
```

> サーバー ↔ クライアント間で受け渡すレスポンス型は OpenAPI 仕様から生成する（`components["schemas"]["Goal"]` 等）。Valibot は **入力検証**に用い、手書きの response 型は持たない（[openapi-workflow.md](./openapi-workflow.md) 参照）。

### import パス

```ts
// Hono ルートのバリデータから
import { createGoalSchema } from "@external/dto/goal/goal.dto";

// フォーム / mutation から（型のみ）
import type { CreateGoalInput } from "@external/dto/goal/goal.dto";
```

---

## 8. ルート要素パターン（React Router）

ルートの `element` は `src/pages/` の thin shell。`components/pages/{domain}/{screen}/index.tsx`（Container）を呼ぶだけにする（旧スタックの RSC テンプレートに相当）。ルート定義は `src/pages/router.tsx` に集約する（[screens.md](./screens.md) 参照）。

```tsx
// src/pages/(authenticated)/goals/index.tsx — ルート shell
import { GoalsListPage } from "@components/pages/goals/list";

export const GoalsListRoute = (): React.ReactElement => {
  return <GoalsListPage />;
};
```

```tsx
// src/pages/router.tsx（抜粋）
{ path: "/goals", element: <GoalsListRoute /> },
```

---

## 9. types の配置ルール

| スコープ | 配置先 | 例 |
|---------|--------|-----|
| API レスポンス型 | OpenAPI 生成型（手書きしない） | `components["schemas"]["Goal"]` |
| 画面（domain）内のドメイン型 | `components/pages/{domain}/shared/types.ts` | `components/pages/goals/shared/types.ts` |
| ユーザー型（全体共有） | `src/shared/types/user.ts` | `User` 型 |
| Props 型 | コンポーネントファイル内で定義 | `type GoalsListPresenterProps = { ... }` |

- サーバーと受け渡す型は OpenAPI 生成型を使う（[openapi-workflow.md](./openapi-workflow.md) 参照）
- 画面固有の派生型・enum / union type は `{domain}/shared/types.ts` に集約

