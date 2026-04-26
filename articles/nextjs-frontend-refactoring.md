---
title: 'Next.js App Router の features/ が崩壊する前にやったフロントエンドリファクタリング'
emoji: '🏗'
type: 'tech'
topics: ['nextjs', 'react', 'typescript', 'フロントエンド', '個人開発']
published: false
---

## はじめに

個人開発で Next.js App Router を使ったタスク管理アプリを作っています。機能が増えるにつれて `features/` ディレクトリの構成が徐々に崩れ、「動くけど触りたくない」コードが増えてきました。

新機能を追加するたびに「このファイルどこに置くんだっけ」「この hooks と fetchers 何が違うんだっけ」と迷う時間が増え、開発速度が目に見えて落ちてきたため、機能追加を一旦止めてリファクタリングを実施しました。

この記事では、リファクタリング前に抱えていた課題、設計方針、具体的な移行パターンをまとめます。

---

## リファクタリング前の課題

振り返ると、大きく 5 つの課題がありました。

| # | 課題 | 具体例 |
|---|------|--------|
| 1 | コンポーネントの責務混在 | 1 ファイルに fetch 関数の呼び出し・状態管理・描画ロジックが同居 |
| 2 | fetchers の散在 | feature ごとに `fetchers/` ディレクトリがあり、hooks と役割が重複 |
| 3 | ディレクトリ構成の不統一 | feature によって構成がバラバラで、新規参入時に迷う |
| 4 | feature の境界が曖昧 | `dashboard` と `tasks` の責務が重複、`timer` が画面名になっている |
| 5 | 共有コードの配置が曖昧 | `src/` 直下に `components/`、`hooks/`、`lib/` が散らばっている |

### 1. コンポーネントの責務混在

典型的な例として、Presenter コンポーネントの中でデータ取得・ミューテーション・UI 描画がすべて行われていました。

```tsx
// Before: GoalDetailPresenter.tsx（イメージ）
"use client";

export function GoalDetailPresenter({ goalId }: { goalId: string }) {
  // データ取得
  const goal = useGetGoal(goalId);
  const milestones = useGetMilestones(goalId);
  const tasks = useGetTasks(goalId);

  // ミューテーション（10個以上の fetcher を直接 import）
  const handleCreateTask = async (data: TaskInput) => {
    await createTask(goalId, data);  // fetcher から直接呼び出し
    mutate(`/api/goals/${goalId}/tasks`);
  };
  const handleUpdateTask = async (taskId: string, data: TaskInput) => {
    await updateTask(taskId, data);
    mutate(`/api/goals/${goalId}/tasks`);
  };
  // ... handleDeleteTask, handleCreateMilestone, etc.

  // 描画（300行以上）
  return (
    <div>
      <GoalHeader goal={goal} />
      <MilestoneList milestones={milestones} onCreate={handleCreateMilestone} />
      <TaskList tasks={tasks} onCreate={handleCreateTask} onUpdate={handleUpdateTask} />
    </div>
  );
}
```

「Presenter」という名前なのに、データ取得もミューテーションもすべて抱えている状態です。

### 2. fetchers の散在

```
features/goals/
  fetchers/
    fetchGoal.ts
    fetchGoals.ts
    fetchMilestones.ts
    createGoal.ts
    updateGoal.ts
    deleteGoal.ts
    createMilestone.ts
    ...（13ファイル）
  hooks/
    useGetGoal.ts      # 中で fetchGoal を呼んでいる
    useGetGoals.ts     # 中で fetchGoals を呼んでいる
```

`fetchers/` は単に `fetch()` をラップしただけの関数群で、hooks の中からしか呼ばれません。「fetch 関数を分離する」という判断自体は悪くないのですが、実質的に hooks と 1:1 対応になっており、ファイル数が倍になるだけでした。

### 3. ディレクトリ構成の不統一

feature ごとに構成がバラバラでした。

```
features/
  goals/          # fetchers/ + hooks/ + components/GoalDetail/ + components/GoalsList/
  dashboard/      # fetchers/ + hooks/ + components/WeeklyPlanning/
  timer/          # fetchers/ + components/（hooks なし）
  settings/       # fetchers/ + components/client/Account/ + components/client/Profile/...
  insights/       # fetchers/ + components/InsightsDashboard/
```

「このfeatureのhooksはどこ？」「コンポーネントのサブディレクトリ名は何？」を毎回確認する必要がありました。

### 4. feature の境界が曖昧

- `tasks` feature にタスクの CRUD があるが、`dashboard` からも同じタスク操作が必要
- `timer` は「ポモドーロタイマー」というドメインなのに画面名になっている
- `dashboard` と `tasks` でタスク関連のコードが重複

### 5. 共有コードの配置が曖昧

`src/` 直下に `components/`、`hooks/`、`lib/` が散らばり、feature 固有なのか共有なのか判断しづらい状態でした。

---

## 設計方針

リファクタリングにあたり、4 つの原則を決めました。

### 原則 1: Container / Presenter パターン

コンポーネントの責務を明確に分離します。

| 役割 | 責務 | ファイル配置 |
|------|------|-------------|
| Container | hooks の呼び出し、状態管理 | `components/client/XxxContainer.tsx` |
| Presenter | props を受け取って描画するだけ | `components/client/XxxPresenter.tsx` |
| UI | 再利用可能な小さい部品 | `components/ui/Xxx.tsx` |

### 原則 2: server / client / ui の 3 層コンポーネント分類

```
components/
  server/   # RSC（Server Component）。データ取得 + Container への受け渡し
  client/   # Client Component。Container/Presenter パターン
  ui/       # 純粋な表示コンポーネント。状態を持たない
```

App Router の RSC を活かすため、server → client → ui の単方向データフローを徹底します。

### 原則 3: hooks/query + hooks/mutation の分離

```
hooks/
  query/      # useGetXxx.ts — データ取得 + キャッシュ
  mutation/   # useCreateXxx.ts, useUpdateXxx.ts, useDeleteXxx.ts
```

`fetchers/` は廃止し、fetch ロジックは hooks 内に統合します。外部から plain function として必要な場合は hooks ファイルから named export します。

### 原則 4: feature はドメイン単位

feature の分割基準を「画面」から「ドメイン」に変更します。

| Before | After | 理由 |
|--------|-------|------|
| `tasks` | 削除（`dashboard` に統合） | タスク操作は dashboard の文脈でしか使わない |
| `timer` | `pomodoroTimer` | 「タイマー」ではなく「ポモドーロタイマー」というドメイン |
| `goals` | `goals/list` + `goals/detail` | 一覧と詳細で hooks/types が異なる |
| `reviews` | `reviews/list` + `reviews/detail` | 同上 |

---

## Before / After のディレクトリ構成

### Before: goals feature

```
features/goals/
├── fetchers/
│   ├── fetchGoal.ts
│   ├── fetchGoals.ts
│   ├── fetchMilestones.ts
│   ├── createGoal.ts
│   ├── updateGoal.ts
│   ├── deleteGoal.ts
│   ├── createMilestone.ts
│   ├── updateMilestone.ts
│   ├── deleteMilestone.ts
│   ├── createTask.ts
│   ├── updateTask.ts
│   ├── deleteTask.ts
│   └── fetchTasks.ts
├── hooks/
│   ├── useGetGoal.ts
│   └── useGetGoals.ts
├── types/
│   └── goal.ts          # Goal, Milestone, Task 全部入り
└── components/
    ├── GoalDetail/       # サブディレクトリにネスト
    │   ├── GoalDetailContainer.tsx
    │   ├── GoalDetailPresenter.tsx
    │   ├── MilestoneToolbar.tsx
    │   ├── TaskListRow.tsx
    │   └── ...
    └── GoalsList/
        ├── GoalsListContainer.tsx
        └── GoalsListPresenter.tsx
```

### After: goals feature

```
features/goals/
├── list/
│   ├── types/
│   │   └── goal.ts
│   ├── hooks/
│   │   ├── query/
│   │   │   └── useGetGoals.ts
│   │   └── mutation/
│   │       └── useCreateGoal.ts
│   └── components/
│       ├── server/
│       │   ├── GoalsPageTemplate.tsx
│       │   └── index.ts
│       └── client/
│           ├── GoalsListContainer.tsx
│           ├── GoalsListPresenter.tsx
│           └── index.ts
└── detail/
    ├── types/
    │   ├── goal.ts
    │   ├── milestone.ts
    │   └── task.ts
    ├── hooks/
    │   ├── query/
    │   │   ├── useGetGoal.ts
    │   │   ├── useGetMilestones.ts
    │   │   └── useGetTasks.ts
    │   └── mutation/
    │       ├── useCreateMilestone.ts
    │       ├── useUpdateMilestone.ts
    │       ├── useDeleteMilestone.ts
    │       ├── useCreateTask.ts
    │       ├── useUpdateTask.ts
    │       ├── useDeleteTask.ts
    │       ├── useUpdateGoal.ts
    │       └── useDeleteGoal.ts
    └── components/
        ├── server/
        │   ├── GoalDetailPageTemplate.tsx
        │   └── index.ts
        ├── client/
        │   ├── GoalDetailContainer.tsx
        │   ├── GoalDetailPresenter.tsx
        │   └── index.ts
        └── ui/
            ├── TaskListRow.tsx
            ├── TaskListSection.tsx
            ├── TaskListGroupHeader.tsx
            ├── TaskListCompletionTabs.tsx
            ├── TaskFormModal.tsx
            ├── MilestoneToolbar.tsx
            ├── MilestoneFormModal.tsx
            └── GoalFormModal.tsx
```

### 全 feature の変更サマリー

| feature | Before | After | 主な変更 |
|---------|--------|-------|----------|
| goals | フラット構成 + fetchers 13 ファイル | list/detail 分割 + hooks 統合 | fetchers 全廃、types 分割 |
| dashboard | fetchers/ + WeeklyPlanning/ | hooks/ + server/client/ui | tasks feature を統合、hooks フラット化 |
| reviews | フラット構成 + fetchers | list/detail 分割 | goals と同じパターンで移行 |
| insights | InsightsDashboard/ + fetchers | server/client/ui + hooks/query | fetcher を hooks に統合 |
| pomodoroTimer | timer/ + fetchers | pomodoroTimer/ + hooks/mutation | リネーム + fetcher 統合 |
| settings | fetchers + 分散 hooks | hooks/mutation + client/ | 未使用 fetcher 削除、hooks 集約 |
| auth | — | hooks/mutation + server/client | 変更なし（元から整理済み） |

---

## 具体的な移行パターン

### Pattern 1: fetcher → hook への移行

Before: `fetchers/` と `hooks/` が分離している。

```tsx
// Before: fetchers/fetchGoals.ts
export async function fetchGoals(): Promise<Goal[]> {
  const res = await fetch("/api/goals");
  if (!res.ok) throw new Error("Failed to fetch goals");
  return res.json();
}

// Before: hooks/useGetGoals.ts
import useSWR from "swr";
import { fetchGoals } from "../fetchers/fetchGoals";

export function useGetGoals() {
  return useSWR("/api/goals", fetchGoals);
}
```

After: hook 内に fetch ロジックを統合。外部から plain function が必要な場合は named export。

```tsx
// After: hooks/query/useGetGoals.ts
import useSWR from "swr";
import type { Goal } from "../../types/goal";

export async function fetchGoals(): Promise<Goal[]> {
  const res = await fetch("/api/goals");
  if (!res.ok) throw new Error("Failed to fetch goals");
  return res.json();
}

export function useGetGoals() {
  return useSWR("/api/goals", fetchGoals);
}
```

ファイル数が半減し、「データ取得に関することはこの hooks ファイルを見ればいい」という状態になります。

### Pattern 2: 巨大コンポーネント → Container / Presenter 分離

Before: Presenter に全ロジックが集中。

```tsx
// Before: GoalDetailPresenter.tsx（300行超）
"use client";

export function GoalDetailPresenter({ goalId }: { goalId: string }) {
  const { data: goal } = useGetGoal(goalId);
  const { data: milestones } = useGetMilestones(goalId);
  const { data: tasks } = useGetTasks(goalId);

  const handleCreateTask = async (data: TaskInput) => {
    await createTask(goalId, data);
    mutate(`/api/goals/${goalId}/tasks`);
  };
  // ... 10個以上のハンドラ

  return <div>{/* 描画ロジック */}</div>;
}
```

After: Container がロジック、Presenter が描画を担当。

```tsx
// After: GoalDetailContainer.tsx
"use client";

export function GoalDetailContainer({ goalId }: { goalId: string }) {
  const { data: goal } = useGetGoal(goalId);
  const { data: milestones } = useGetMilestones(goalId);
  const { data: tasks } = useGetTasks(goalId);

  const { trigger: createTask } = useCreateTask(goalId);
  const { trigger: updateTask } = useUpdateTask(goalId);
  const { trigger: deleteTask } = useDeleteTask(goalId);

  return (
    <GoalDetailPresenter
      goal={goal}
      milestones={milestones}
      tasks={tasks}
      onCreateTask={createTask}
      onUpdateTask={updateTask}
      onDeleteTask={deleteTask}
    />
  );
}

// After: GoalDetailPresenter.tsx
export function GoalDetailPresenter({
  goal,
  milestones,
  tasks,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
}: GoalDetailPresenterProps) {
  return (
    <div>
      <GoalHeader goal={goal} />
      <MilestoneList milestones={milestones} />
      <TaskList
        tasks={tasks}
        onCreate={onCreateTask}
        onUpdate={onUpdateTask}
        onDelete={onDeleteTask}
      />
    </div>
  );
}
```

### Pattern 3: server/ の RSC テンプレート導入

App Router の `page.tsx` は薄くして、feature 側の Server Component にロジックを寄せます。

```tsx
// app/(authenticated)/goals/page.tsx
import { GoalsPageTemplate } from "@/features/goals/list/components/server";

export default function GoalsPage() {
  return <GoalsPageTemplate />;
}

// features/goals/list/components/server/GoalsPageTemplate.tsx
import { GoalsListContainer } from "../client";

export function GoalsPageTemplate() {
  return (
    <div>
      <h1>Goals</h1>
      <GoalsListContainer />
    </div>
  );
}
```

`page.tsx` が 3 行で済み、feature ディレクトリ内で完結します。

### Pattern 4: feature 統合（tasks → dashboard）

`tasks` feature は独立した画面を持たず、`dashboard` の文脈でしか使われていませんでした。

```
# Before
features/tasks/         # タスクの CRUD hooks + fetchers
features/dashboard/     # dashboard 画面（tasks を import）

# After
features/dashboard/     # タスク操作も含めて dashboard に統合
  hooks/
    query/
      useGetDashboardTasks.ts
    mutation/
      useMoveTask.ts
  components/
    ui/
      KanbanCard.tsx
      KanbanColumn.tsx
```

統合の判断基準は「その feature が独立した画面を持つか」です。tasks は dashboard 以外から参照されなかったため、統合しました。

---

## 移行の進め方

### 1. feature 単位で段階的に移行

一度に全体を書き換えるのではなく、1 feature ずつ移行しました。

```
goals → dashboard → insights → reviews → pomodoroTimer → settings
```

最初に `goals` を移行してパターンを確立し、残りの feature に横展開しました。

### 2. tsc + lint で都度検証

各 feature の移行後に型チェックと lint を実行し、壊れていないことを確認しました。

```bash
npx tsc --noEmit
npm run lint
```

import パスの変更が多いため、型チェックが特に有効でした。

### 3. 1 feature 1 コミット

```
refactor(goals): restructure goals feature with list/detail split
refactor(dashboard): integrate tasks feature into dashboard
refactor(insights): restructure with server/client/ui pattern
refactor(reviews): restructure reviews feature with list/detail split
refactor(timer): rename to pomodoroTimer and remove fetchers
refactor(settings): consolidate hooks and remove unused fetchers
```

何か問題があったときにコミット単位で revert できるようにしました。

---

## 移行結果

| 指標 | 数値 |
|------|------|
| 変更ファイル数 | 253 files changed |
| 追加行数 | +3,109 |
| 削除行数 | -3,878 |
| 差分 | **-769 行**（コードが減った） |
| fetchers/ 削除 | 30+ ファイル |
| features/tasks/ | 統合削除 |
| timer → pomodoroTimer | リネーム |

コードの総量が減ったのは、fetchers と hooks の重複が解消されたためです。

---

## まとめ

今回のリファクタリングで得た学びをまとめます。

**やってよかったこと:**

- **設計原則を先に決めた**: Container/Presenter、server/client/ui の分類、hooks の分離ルールを先に決めたことで、迷わず移行できた
- **1 feature ずつ移行した**: 全体を一気にやらず、goals でパターンを確立してから横展開した
- **tsc が最強の検証ツール**: import パス変更が大量にあったが、型チェックで漏れを全て検出できた

**気をつけるべきこと:**

- **「画面 = feature」にしない**: feature はドメイン単位で切るべき。画面単位で切ると、画面をまたぐ共通処理の置き場がなくなる
- **fetcher と hook を分けすぎない**: 小規模なアプリでは hook 内に fetch ロジックを含めたほうがシンプル
- **早めにやる**: 規模が大きくなるほど移行コストが上がる。「触りたくない」と感じたときが移行のタイミング

個人開発だからこそ「動いているし後でいいか」と先延ばしにしがちですが、開発速度の低下は確実にモチベーションを削ります。構成に違和感を感じたら、早めに手を入れることをおすすめします。
