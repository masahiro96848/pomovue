# 画面仕様書 — 全体概要

**更新日**: 2026-05-31
**対象スタック**: Vite + React Router v7（Library mode / SPA）+ TanStack Query + shadcn/ui

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの画面構成・ルーティング・ユーザーフローを定義する。Web は **Vite + React Router v7（Library mode / SPA / CSR）** で動く。データ取得・フックは [state-and-hooks.md](./state-and-hooks.md)、デザインは [design-system.md](./design-system.md) を参照。

> 旧スタック（Next.js App Router / RSC / SSR）の `app/` ディレクトリ規約・`page.tsx` / `layout.tsx` / `error.tsx` / `not-found.tsx` は、React Router の routing 構造（本ファイル「ルーティング構造」節）に置き換わる。各画面の **機能仕様・UI 挙動は新旧で変わらない**ため、本ファイルの画面別セクションはそのまま新スタックに適用できる。

---

## サービスコンセプト

> **「ポモドーロで集中し、振り返りで目標に近づく」**

ポモドーロで集中して記録し、振り返りで気づきを得て、改善を繰り返す。
目標に向かって少しずつ前進するループが Growvie の価値。

### コアループ

```
Today（ポモドーロ実行）
  → データ蓄積（自動集計）
  → Review（サマリー + 達成判定 + 提案）
  → 目標設定（採用/スキップ）
  → Today バナー（リマインド + 進捗表示）
  → Today（ポモドーロ実行）← ループが閉じる
```

### 競合との違い

| 機能 | Toggl | Forest | Todoist | Notion | Growvie |
|---|---|---|---|---|---|
| 時間を記録する | ○ | ○ | × | 手動 | ○ |
| ゴール別に集計する | ○ | × | × | 手動 | ○ |
| 先週と比較する | ○ | × | × | 手動 | ○ |
| **振り返りから次の行動が自動で決まる** | × | × | × | × | **○** |
| **目標に対する達成度を自動判定する** | × | × | × | × | **○** |
| **改善ループが仕組みとして回る** | × | × | × | × | **○** |

> 詳細: `docs/development/growvie-redesign.md`

---

## 画面構成マップ

```
                    ┌──────────────┐
                    │  ランディング │ (/)
                    └──────┬───────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐
        │  ログイン │ │ 新規登録  │
        │ (/login)  │ │ (/signup) │
        └────┬─────┘ └────┬─────┘
             └──────┬──────┘
                    ▼
    ┌───────────────────────────────────────────┐
    │           認証済みエリア (app)              │
    │                                           │
    │  ┌─────────────────────────────────────┐  │
    │  │  サイドバー + ヘッダー              │  │
    │  │                                     │  │
    │  │  [Tasks]     ← タスク管理（Today）     │  │
    │  │  [Goals]     ← ゴール管理           │  │
    │  │  [Calendar]  ← カレンダー（予定）   │  │
    │  │  [Reviews]   ← 振り返り             │  │
    │  │  [Insights]  ← 気づき               │  │
    │  │  [Settings]  ← 設定                 │  │
    │  │                                     │  │
    │  │  [Timer]     ← グローバルタイマー    │  │
    │  │  （ヘッダー右上に常時表示）          │  │
    │  │                                     │  │
    │  └─────────────────────────────────────┘  │
    └───────────────────────────────────────────┘
```

---

## ユーザーフロー

### フロー1: 日々の記録（毎日）

```
1. タスク画面を開く
2. タスクカードをクリック → 詳細ドロワーからポモドーロ開始
3. ヘッダー右上のコンパクトタイマーで進捗を確認（どのページでも表示）
4. タイマー完了 → 完了モーダルで集中度をワンタップ記録
5. ヘッダーの TodayPomodoroProgress で今日の進捗を確認
```

### フロー2: 集中して作業（ポモドーロ）

```
1. タスク画面またはゴール詳細でタスクを選ぶ
2. タスク詳細ドロワーからポモドーロ開始
3. グローバルタイマーが作業を計測（他のページに移動しても継続）
4. タイマー完了 → 集中度記録 → 休憩タイマー → 次のポモドーロ
5. 4セッション完了で長い休憩
```

### フロー3: 週次振り返り（毎週）— Redesign で改修予定

```
1. 条件達成でリマインダーバナー表示
2. レビュー画面を開く → 今週のデータが自動でまとまっている
3. S1: サマリー + バーグラフ（pomo 数・時間・ゴール別配分 + 先週差分）
4. S2: 前回 Review で設定した目標の達成率 + 各目標の進捗率
5. S3: 来週の目標設定（提案を採用/スキップ + pomo/時間で目標値カスタマイズ）
6. S4: ひとことメモ（任意）
```

> 詳細: `docs/development/growvie-redesign.md` Section 6

### フロー4: 自分を知る（いつでも）

```
1. サイドバーから「インサイト」を開く
2. スタットカード（ストリーク・累計ポモドーロ・作業時間・週平均）を確認
3. 週間ポモドーロ推移で成長の軌跡を確認
4. 月別サマリーで長期の傾向を確認
```

---

## 画面一覧と優先度

| # | 画面名 | パス | 状態 |
|---|--------|------|------|
| 1 | ランディング | `/` | 実装済み |
| 2 | ログイン | `/login` | 実装済み |
| 3 | 新規登録 | `/signup` | 実装済み |
| 4 | タスク（Today / カレンダー実行） | `/tasks` | 実装済み |
| 4b | カレンダー（月表示・閲覧専用） | `/calendar` | 実装済み（Issue #552） |
| 4c | 来週の計画（週グリッド D&D） | `/plan` | 実装済み（Issue #552） |
| 5 | ゴール一覧 | `/goals` | 実装済み |
| 6 | ゴール詳細 | `/goals/[id]` | 実装済み |
| 7 | 週次レビュー | `/review` | 実装済み |
| 8 | インサイト | `/insights` | 実装済み |
| 9 | 設定 | `/settings` | 実装済み |
| 11 | 利用規約 | `/terms` | 実装済み |
| 12 | プライバシーポリシー | `/privacy` | 実装済み |
| 13 | オンボーディング | `/onboarding` | 実装済み（Issue #435） |

> **注**: フォーカス専用画面 (`/focus`) は設けず、グローバルタイマーを認証済みレイアウト（`AppLayout`）に常駐させて実現する。

---

## ルーティング構造（React Router v7 / Library mode）

Web は SPA（CSR）。ルート定義は `createBrowserRouter` で一元管理し、`src/main.tsx` の `RouterProvider` に渡す。Next.js のファイルベースルーティング（`app/` 規約）は使わない。`src/pages/` 配下を `(public)` / `(guest)` / `(authenticated)` / `(onboarding)` のルートグループで整理し、各グループの `_layout.tsx` がレイアウト要素 + ガード loader を提供する（[architecture.md](./architecture.md) §7 参照）。各 leaf は `components/pages/` の `index.tsx` を描画する薄い shell。

### ルート定義

```tsx
// src/pages/router.tsx
import { createBrowserRouter } from "react-router";

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,            // pages/(public)/_layout.tsx（ガードなし）
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/terms", element: <TermsPage /> },
    ],
  },
  {
    element: <GuestLayout />,             // pages/(guest)/_layout.tsx（認証済 → /tasks）
    loader: guestLoader,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/signup", element: <SignupPage /> },
    ],
  },
  {
    element: <AuthedLayout />,            // pages/(authenticated)/_layout.tsx（AppLayout + 認証ガード）
    loader: authedLoader,                // 未認証・未オンボーディングをリダイレクト
    errorElement: <AppErrorBoundary />,  // 認証済みエリアのエラーバウンダリ
    children: [
      { path: "/tasks", element: <TasksPage /> },
      { path: "/calendar", element: <CalendarPage /> },
      { path: "/plan", element: <PlanPage /> },
      { path: "/goals", element: <GoalsPage /> },
      { path: "/goals/:id", element: <GoalDetailPage /> },
      { path: "/review", element: <ReviewPage /> },
      { path: "/insights", element: <InsightsPage /> },
      { path: "/settings", element: <SettingsPage /> },
    ],
  },
  {
    element: <OnboardingLayout />,        // pages/(onboarding)/_layout.tsx（未認証 → /login、完了済 → /tasks）
    loader: onboardingLoader,
    children: [{ path: "/onboarding", element: <OnboardingPage /> }],
  },
  { path: "*", element: <NotFoundPage /> },  // 404
]);
```

各 `element`（`<TasksPage />` 等）は `src/pages/(authenticated)/tasks.tsx` 等の薄い shell で、`components/pages/{domain}/{screen}/index.tsx`（Container）を描画するだけ。

| 旧（Next.js App Router） | 新（React Router v7） |
|---|---|
| `app/(authenticated)/layout.tsx` | `<AuthedLayout>`（親ルートの `element`） |
| `app/tasks/page.tsx` | `{ path: "/tasks", element: <TasksPage /> }` |
| `app/goals/[id]/page.tsx` | `{ path: "/goals/:id", ... }` |
| `app/error.tsx` / `(authenticated)/error.tsx` | ルートの `errorElement` |
| `app/not-found.tsx` | catch-all ルート（`path: "*"`） |
| `useRouter()` / `redirect()` | `useNavigate()` / `redirect()`（loader 内） |
| `<Link href>` | `<Link to>`（`react-router`） |
| `useParams()`（Next.js） | `useParams()`（react-router） |

### 認証ガード（route guard）

認証チェックは認証済みエリアの親ルートの `loader` に集約する。未認証なら `/login`、未オンボーディングなら `/onboarding` へ `redirect` する。

```ts
// src/pages/(authenticated)/_layout.tsx（loader をコロケート）
import { redirect } from "react-router";
import { fetchSession } from "@external/auth/session";

export const authedLoader = async (): Promise<null> => {
  const session = await fetchSession();   // Better Auth セッション確認
  if (!session) throw redirect("/login");
  if (!session.user.onboardedAt) throw redirect("/onboarding");
  return null;
};
```

- セッションは Better Auth（Cookie / Bearer）で検証する（[auth.md](./auth.md) 参照）。**最終的な認可は API 層（Hono auth middleware）が担保**し、フロントの loader は UX 上のリダイレクトを担当する
- `/onboarding` も親ルート配下に置くが、完了済みでアクセスした場合は `/tasks` へ戻す（オンボーディング節参照）
- 画面データの取得は基本 TanStack Query に寄せる。loader はガード・リダイレクト用途を中心に使う（[state-and-hooks.md](./state-and-hooks.md) 参照）

### index / template / presenter の React Router への適用

旧スタックの「RSC テンプレート（`page.tsx` → `XxxPageTemplate`）」は無くなり、`src/pages/**` の薄い shell が `components/pages/` の `index.tsx`（Container）を描画する。責務分離は index / template / presenter の3層で行う。

| レイヤー | 役割 | 配置 |
|---------|------|------|
| ルート shell | React Router の route 要素。`index.tsx` を呼ぶだけ（ロジック・useState なし） | `src/pages/(authenticated)/goals/index.tsx` |
| `index.tsx`（Container） | 画面の hooks（TanStack Query / mutation / UI 状態）を呼び、`template` に props で渡す | `components/pages/{domain}/{list\|detail}/index.tsx` |
| `template.tsx`（Layout） | props を受けて presenter + modal を配置（`React.memo`）。hook は呼ばない | `components/pages/{domain}/{list\|detail}/template.tsx` |
| `presenter.tsx`（UI 組み立て） | `ui/` の部品を集約して JSX を返す（`useState` / `useEffect` 禁止） | `components/pages/{domain}/.../components/{op}/presenter.tsx` |

- SPA のため Server / Client コンポーネントの区別はない。旧 `components/server/`（RSC テンプレート）・`components/client/` は廃止し、すべて通常の React コンポーネントになる
- データ取得は `index.tsx`（Container）内の query hook で行う（loader ではなく）。loader はガード・リダイレクト用途を基本とする
- 単一 presenter の簡素な画面は `template.tsx` を省略してよい（[architecture.md](./architecture.md) 参照）

---

## 各画面の詳細仕様

各画面の詳細仕様は本ファイルのインラインセクションを参照。

---

## ランディング（`/`）— 実装済み

未ログインユーザー向けの訴求 LP。コンセプト「毎週、少しずつ、時間の使い方がうまくなる。」を軸に、アプリ画面のモック（カレンダー型 Today 画面・タイマー・インサイト・週次レビュー）を見せて中身が伝わる構成。旧スタック（Next.js）の LP デザインを新スタックへ移植し、ヒーロー / 機能セクションのアプリモックは現行のカレンダー UI（時間軸グリッド + インボックス）に合わせて作り直した。

### アートディレクション（Warm Orange）

- 配色: アプリ本体と同じ Warm Orange（プライマリ `#f97316`）をクリーム背景（`#fffaf5` / `#fff7ed`）に乗せる。`lp-section--dark` / フッターは濃いブラウン系グラデーション + 白文字
- フォント: 見出し `M PLUS Rounded 1c`（`.font-brand`）、本文 `Plus Jakarta Sans`。`index.html` で Google Fonts を読み込み
- CSS は専用ファイル `landing.css` に `.lp-*` 名前空間で凝集。CSS 変数は `:root` ではなく `.lp-page` スコープに閉じ込め、アプリ本体のトークンへ漏らさない。ヘッダー影は常時表示（JS スクロール検知は廃止）、フッターは単独配置のため自前の暗色グラデ背景を持たせる
- スクロール表示アニメ: `useRevealOnScroll`（IntersectionObserver で `.lp-reveal--visible` を付与）。`prefers-reduced-motion` に対応

### セクション構成（上から）

1. ヘッダー（ロゴ + 無料で始める） — sticky・常時影
2. ヒーロー（見出し「毎週、少しずつ、時間の使い方がうまくなる。」+ CTA + ブラウザ風モック（カレンダー型 Today 画面 + インボックス）+ フローティングバッジ3枚）
3. 共感パート（だらだら / 時間が見えない / 毎週同じ の課題3枚）
4. ポモドーロ解説（SVG タイマー + シンプルな3ステップ）
5. コアサイクル（計画 → 集中 → 積み上げ → 振り返る の4ステップ）
6. 機能セクション（カレンダー / タイマー / インサイト / 週次レビューのアプリモック4種を交互レイアウトで）
7. フィロソフィー（`lp-section--dark` の引用）
8. 競合比較表（Growvie vs タイムトラッカー A / タスク管理 B / 集中タイマー C）
9. FAQ + 最終 CTA（「今日から、時間と向き合おう。」）+ フッター

### コンポーネント構成（index/presenter）

`src/components/pages/landing/`。状態・hook を持たない静的画面のため template は省略。

```
landing/
├── index.tsx        # Container（LandingPresenter を返す + landing.css を import）
├── presenter.tsx    # `.lp-page` ルートに全セクションを縦に配置
├── landing.css      # `.lp-*` 名前空間の専用スタイル（変数は .lp-page スコープ）
├── hooks/
│   └── useRevealOnScroll.ts   # IntersectionObserver でスクロール表示アニメ
├── legal/           # 利用規約・プライバシーポリシー（LP の chrome を再利用）
│   ├── LegalLayout.tsx        # LandingHeader / Footer + landing.css を再利用する共通 chrome
│   ├── privacy/               # index.tsx（薄い Container）+ presenter.tsx（本文）
│   └── terms/                 # 同上
└── ui/              # LandingHeader / HeroSection（DashboardPreview 内包）/ PainSection /
                     # PomodoroSection / ConceptSection / FeatureSection（モック4種内包）/
                     # PhilosophySection / ComparisonSection / FaqSection /
                     # FinalCtaSection / LandingFooter / CalendarMock（hero と機能セクションで共有）
```

- 配色・フォントは `.lp-*` クラスで完結させ、アプリの Warm Orange トークンには影響させない
- CTA は `<Link to="/signup">` / `<Link to="/login">`（React Router）。フッターは `/terms` / `/privacy` へリンク（実装済み）
- 利用規約・プライバシーポリシーは `landing/legal/` 配下に凝集し、`LegalLayout` で LP のヘッダー / フッター / `landing.css` を再利用する（別 domain にすると chrome の共有で画面間 import 違反になるため）

---

## タスク（`/tasks`）— 実装済み

時間軸グリッド（カレンダー型）+ インボックスのタスク管理画面（Issue #451 でかんばんから再設計）。左に日別の時間軸カレンダー、右（モバイルは折りたたみ）に未スケジュールの「インボックス」を置き、ドラッグ&ドロップで予定を組む。

### ビューモード

旧 Today / Week タブは廃止。`CalendarHeader` の切り替えで**表示日数**を変える。

| モード | 値 | 表示 | ナビ単位 |
|------|------|------|---------|
| Today | `today` | 起点日 1 日 | 1 日ずつ |
| 3 日 | `few-days` | 起点日から連続 3 日（`FEW_DAYS_COUNT`） | 3 日ずつ |

- ヘッダーは「前へ / 今日 / 次へ」のナビ + 期間ラベル（`rangeLabel`）+ モード切替
- 「今日」ボタンで起点日を当日へリセット（`onJumpToToday`）

### レイアウト

```
┌────────────────────────────────────────────────────────┐
│  [Today][3日]   ‹ 前へ  今日  次へ ›   6/5（木）        │ CalendarHeader
├────────────────────────────────────────────────────────┤
│  ▸ 週間目標バナー（折りたたみ）                          │ WeeklyGoalBanner
├──────────────────────────────────┬─────────────────────┤
│  0:00 ┌──────────────┐           │  インボックス    +  │
│  1:00 │              │           │  [未予定カード]      │
│   …   │  [予定ブロック]│  ← DnD →  │  [未予定カード]      │
│  9:00 │  ▭ リサイズ    │           │  (PC: 右 aside 360px)│
│   …   └──────────────┘           │  (SP: 上部に折りたたみ)│
│ 24:00                            │                      │
└──────────────────────────────────┴─────────────────────┘
   DaysGrid（24h / 15分スロット）        InboxPanel
```

- カレンダーは `scrollRef` を持つスクロール領域。マウント時に現在時刻が上部寄りに来る位置へ自動スクロール
- 複数日表示（3 日）では各日が 1 カラム。Today は 1 カラムを中央寄せ（`md:max-w-3xl`）
- モバイルはインボックスを `<details>` で上部に折りたたみ、PC は右 `<aside>`（360px）に常時表示

### 機能

- カレンダーは **0:00〜24:00 の 24 時間グリッド**（Google カレンダー型）。時間スロットは **15 分刻み**（`TIME_GRID.SLOT_MINUTES = 15` / `SLOT_HEIGHT_PX = 16` / `HOUR_HEIGHT_PX = 64`）。初期スクロールは現在時刻が画面上部寄りに来る位置へ自動調整
- ドラッグ&ドロップ（@dnd-kit）で予定を操作（`useTasksDnd`）
  - **インボックス → カレンダー**: 未スケジュールタスクをカラムにドロップ → ドロップ位置を 15 分単位にスナップして `scheduledStartTime` を確定。長さは見積ポモ数（30 分 = 1 pomo）から算出（未設定なら 30 分 + `estimatedPomodoros = 1`）
  - **カレンダー内移動**: ブロックを別日・別時刻へドラッグ → 元の長さを維持したまま `scheduledStartTime` / `scheduledEndTime` を更新
  - **リサイズ**: ブロック下端ハンドルで終了時刻を変更（最小 30 分を確保）
- 予定の保存は `scheduledStartTime` / `scheduledEndTime` を楽観的更新。出力は TZ 付き ISO（`new Date(`${date}T${hm}:00`).toISOString()`）でサーバの `v.isoTimestamp()` 検証に合わせる（naive 文字列は 400 で弾かれるため不可）
- ゴール未紐付けタスクの作成が可能（`goalId` は任意）
- 空きスロットのクリックでその日時を初期値にした作成フォームを開く（`onClickSlot`）。インボックスの「+」は日時なしの作成
- タスクカードにゴール色ラベルと優先度バッジを表示
- タスクカードクリックでタスク詳細ドロワーを表示（モバイル: ボトムシート / PC: 右サイドドロワー）
- タスク詳細からポモドーロ開始・完了切替・編集・削除が可能
- **週間目標バナー**（`WeeklyGoalBanner`。カレンダーヘッダー直下に折りたたみ表示）
  - 全体進捗: ユーザー単位の週間目標（`weeklyPomodoroGoal`）を target とし、今週（月曜始まり JST）の完了ポモドーロ合計を表示（プログレスバー付き。目標未設定時は合計のみ + 「目標未設定」）
  - 開くとゴール別の完了ポモドーロ内訳（件数降順・ゴール未設定は「未分類」）を表示
  - API: `GET /api/insights/weekly-goal`（per-goal の数値目標は持たず done のみ集計）

### タスク配置ロジック（3 レーン）

表示範囲に限定した `GET /api/tasks/calendar?from=&to=` で取得し、**2 段（`scheduledDate` → `scheduledStartTime`）**で 3 レーンに振り分ける（来週の計画＝`/plan` 連携の「インボックス再定義」）。サーバ側で「予定（`scheduledDate` が from..to・全ステータス）＋ インボックス（**`scheduledDate` 未設定** かつ `status=todo`）」だけに絞り、統計（`pomodoroCount` / `totalMinutes`）も返却タスクの `time_entries` のみ集計する（全タスク＋全履歴の読み取りを回避）。

1. **③ カレンダー** … `scheduledStartTime !== null`（時刻確定）。`DaysGrid` が `scheduledDate`（ローカル日付）で表示中の各日カラムへさらに絞り込む
2. **② 今日やることリスト** … `scheduledDate === 今日` かつ `scheduledStartTime === null`（今日やる・時刻未定）。Today ビューでカレンダー上部に並べ、右の時間軸へドラッグして段取る起点にする（`TodayList`。3 日ビューでは非表示）
3. **① インボックス** … `scheduledDate === null`（真の未計画 / バックログ）。`InboxPanel` に表示。完了（done）の未計画タスクはサーバ側で除外される
4. 「予定日だけ決めて時刻は未定」のタスクは `/plan` で日に割り当てて作る。Today 自身は ② → ③（時刻確定）への昇格に専念し、`scheduledDate` 単独の付与はしない
5. 表示範囲は `getVisibleDates(viewMode, anchorDate)`（Today=1 日 / 3 日=連続 3 日）。`from`/`to` はこの範囲の先頭・末尾で、ナビゲーション（前/次/今日）で範囲が変わると再取得する（`useGetTasks` は `keepPreviousData` で再取得中のちらつきを防ぐ）
6. 「完了」は `status=done` の明示トグルのみを正とする（予定の経過やポモドーロ消化で自動完了はしない）。当日に完了した予定タスクはカレンダー上に残す

### 未移行・今後（旧スタックにあった機能）

- **StreakBadge / TodayPomodoroProgress**（ヘッダーの連続日数・今日の進捗）は現 Today に未配線。`GET /api/insights/streak` は server 実装済みだが web 未消費
- **週次振り返りリマインダーバナー**（旧 `/api/weekly-reviews/readiness`）は新スタック未移行（当該エンドポイントも未実装）

### API

- 取得・CRUD は `/api/tasks`（`GET` 一覧 / `POST` 作成 / `PATCH /api/tasks/:id` / `DELETE /api/tasks/:id`）
- DnD の移動・リサイズ・インボックスからの配置はいずれも `PATCH /api/tasks/:id` で `scheduledStartTime` / `scheduledEndTime`（TZ 付き ISO）を更新（楽観的更新）
- 旧 `GET /api/tasks/kanban` は廃止（かんばん再設計に伴い不要）

---

## 来週の計画（`/plan`）— 実装済み

「いつやるか」を週単位で仕分ける独立ページのプランナー（Issue #552）。やり残し＋ゴールのバックログを 7 日の週グリッドへドラッグし、各日に `scheduledDate` だけを割り当てる（時刻は決めない＝Today の役割）。Today=実行、`/plan`=週の仕分け、と役割を分担する。**サイドナビには出さず**、週次レビュー（`/review`）の末尾に置いた導線リンク（「来週の計画を立てましょう」→ `/plan`）からの遷移を主動線とする（振り返り → 計画の流れ）。

### レイアウト

```
┌──────────────┬──────────────────────────────────────────────┐
│ 供給レール    │  [今週] 6/15〜6/21      ‹ 前の週  次の週 ›     │ WeekBoard ヘッダー
│ (SupplyRail) │  ┌──── 進捗サマリー（ProgressSummary）────┐  │
│              │  │ 計画消化 / 見積pomo消化 / 手つかず      │  │
│ 先週のやり残し │  └────────────────────────────────────────┘  │
│ [色チップ]    │  月  火  水  木  金  土  日                    │
│              │  ┌──┬──┬──┬──┬──┬──┬──┐               │
│ ゴールから追加 │  │◔4/6│  │  │  │  │  │  │ ← DayColumn    │
│ [ゴール別]    │  │    │  │  │  │  │  │  │ （負荷リングゲージ）│
│ [色チップ]    │  │[chip]│  │  │  │  │  │               │
└──────────────┴──┴──┴──┴──┴──┴──┴──┘               │
   供給（ドラッグ元 / 戻し先）      7 日グリッド（ドロップ先）
```

- 左 `SupplyRail`（`w-72`・`bg-muted/20` でボードと階層差）= 供給源。**先週のやり残し**（`status=todo` かつ `scheduledDate < 今日`）と**ゴールから追加**（`scheduledDate === null` のバックログ。ゴール別にグループ表示）の 2 セクション（色付きアイコンチップ + **説明文付き** sticky ヘッダー: 「予定日を過ぎた未完了タスク」「日付がまだ決まっていないバックログ」）。レール自体がドロップ先で、ドラッグ中に重ねると「ここにドロップして未計画に戻す」ヒントを表示
- 右 `WeekBoard` = 対象週の 7 日グリッド（月曜始まり JST）。各 `DayColumn` は曜日・日付（今日は `bg-primary` の丸チップ + ヘッダーティント）・**負荷/容量のミニリングゲージ**（見積 pomo 合計 / 曜日タイプ別容量。平日 4・週末 6）。超過時はリング・数値が赤 + 警告アイコン + カラム背景を赤ティント。空の日は「ここにドロップ」プレースホルダ
- 上部 `ProgressSummary` = StatCard パターン（色付きアイコンチップ + **平易なラベルと説明文**: 「タスクの完了」emerald /「ポモドーロの進捗」orange + ミニ進捗バー（100% 超 = 見積以上に集中の注記）/「手つかずのタスク」amber）
- `PlanTaskCard` = **ゴール色を面で使うカレンダー風チップ**（`color-mix` で背景 12% / ボーダー 38% ティント）。grip アイコン（hover で濃く）+ hover リフト、見積はタイマーアイコン付きピル（絵文字🍅は廃止）。ドラッグ中は微回転 + シャドウ
- コンテナは全幅（`max-w` 制限なし）。**週グリッドは各列に最小幅 176px を確保**（`min-w-[1232px]` + `grid-cols-7`）し、収まらないウィンドウ幅では横スクロール
- **供給レールはスクロールコンテナの内側に `sticky left-0` で固定**（Trello 型）。ドラッグ元がコンテナの子孫になるため dnd-kit 標準の autoScroll が効き、端へドラッグするとボードが自動スクロールして**画面外の日へもドロップ可能**（1100px 幅で右端=日曜へのドロップを実機検証済み）。レール背景はグリッドを覆うため不透明（color-mix）。ドラッグ中は `MeasuringStrategy.Always` で droppable を再計測しスクロール後の判定ズレを防止
- `ProgressSummary` はレール+ボードの上に全幅で配置
- 今日を含む週を表示すると、**今日の列が見える位置へ自動スクロール**（`data-date` 属性 + `scrollIntoView`。固定幅化で今日が画面外に隠れるのを防ぐ）
- **モバイル（md 未満）は非提供**: 計画ボードは広い画面前提のため、モバイルでは案内（「計画は PC でどうぞ」EmptyState）のみ表示する（2026-06-10 ユーザー判断。横スクロール案・タップ割り当て案を検討の上で「スマホでは分かりにくい」ため見送り。計画は PC、スマホは Today / カレンダーで実行に集中、という役割分担）
- SupplyRail のセクション見出しは sticky（`bg-card/90` + blur・text-sm + アイコンチップ）でスクロール中も視認可能

### ビュー（対象週）

- 既定は**来週**（`anchorMonday = 今週の月曜 + 7 日`）。「前の週 / 次の週」で移動し、今週より前へは戻れない（`canGoPrev = anchorMonday > 今週の月曜`）
- 容量は v1 では固定値（曜日タイプ別。`getDayCapacity`）。見積 pomo は `estimatedPomodoros ?? 1` で算出（`getTaskEstimate`）

### ドラッグ&ドロップ（`usePlanDnd` / @dnd-kit）

- **供給レール → 日**: `scheduledDate` をその日に設定し、`scheduledStartTime` / `scheduledEndTime` は `null` に揃える（日単位の計画。時刻は Today で決める）
- **日 → 別の日**: `scheduledDate` を付け替え（同じ日へのドロップは無視）
- **日 → 供給レール**: `scheduledDate` / `scheduledStartTime` / `scheduledEndTime` を `null` に戻して未計画化（すでに未計画なら無視）
- **時刻ブロック済み（`scheduledStartTime` あり）のカードはドラッグ不可**（時計アイコンを表示）。誤ドラッグで Today で設定した時刻が剥がれる事故を防ぐ。週グリッドの表示・負荷・進捗サマリーの集計には含まれる
- いずれも `PATCH /api/tasks/:id` の楽観的更新（`useUpdateTask`）

### データ取得（API）

- やり残し: `GET /api/tasks?status=todo&overdueBefore=<今日>`（`scheduledDate < 今日` の未完）
- バックログ: `GET /api/tasks?status=todo&scheduled=none`（`scheduledDate IS NULL`）
- 週内タスク: `GET /api/tasks/calendar?from=<月>&to=<日>`（対象週の `scheduledDate` で各日カラムへ振り分け）
- ゴール: `GET /api/goals`（バックログのグループ化用）
- 画面（domain）間 import 禁止のため、プランナーは plan ドメイン内で**自前の最小ビューモデル**（`PlanTask` / `PlanGoal` と `shared/` の純粋関数）を持つ自己完結構成にし、tasks ドメインの型・ユーティリティは import しない。`queryKey` だけは例外として `taskKeys` / `goalKeys`（定数）を共有し、`useUpdateTask` の楽観的更新が `taskKeys.lists()` を invalidate することで Today / カレンダーとキャッシュ整合を保つ

### 構成

- 配置は `src/components/pages/plan/`。index（Container）/ presenter パターン。モーダルを持たない単一 presenter のため `template` は省略（`DndContext` は presenter で配置）
- 部品は `ui/`（`SupplyRail` / `WeekBoard` / `DayColumn` / `PlanTaskCard` / `ProgressSummary`）、純粋ロジックは `shared/`（`task`〈ビューモデル + mapper〉/ `date` / `capacity` / `load` / `dnd`）に凝集

---

## カレンダー（`/calendar`）— 実装済み

月単位で予定タスクを俯瞰する**閲覧専用**の月表示グリッド（Issue #552 / UI 刷新 #558。Google カレンダー風）。タスクの追加・編集はしない（操作は Today / /plan に集約）が、**詳細の閲覧**はドロワーでできる。

### レイアウト

```
┌──────────────────────────────────────────────┐
│ 2026年 6月      ‹ 前の月  次の月 ›   [今日]    │ CalendarHeader
├──┬──┬──┬──┬──┬──┬──┤
│ 日 │ 月 │ 火 │ 水 │ 木 │ 金 │ 土 │ 曜日ヘッダー（日=赤 / 土=青）
├──┼──┼──┼──┼──┼──┼──┤
│  1 │  2 │ …                          │ DayCell（6 行 × 7 列 = 42 セル）
│ •task                                │   各日: 日付 + 予定タスク最大 3 件
│ •task                                │   （ゴール色ドット + タイトル）
│ +ほか N 件                            │   超過分は「+ほか N 件」
└──┴──┴──┴──┴──┴──┴──┘
```

- `MonthGrid` = 日曜始まりの 6 行グリッド。`buildMonthGrid(monthAnchor)` が月初の曜日でオフセットして 42 セル（前後の月にはみ出す日も埋める）を生成
- `DayCell`（#558 で刷新）= 日付番号 + 予定タスクのチップ。**チップはゴール色を面で使う**（/plan と同じ `color-mix` ティント。done は淡色 + 打ち消し線）。**今日はセル全体を `bg-primary/5` + 日付丸チップで強調**、当月外は `bg-muted/50` + 文字フェード、週末は薄いトーン。**その日の完了ポモ合計**をタイマーアイコン付きチップで右上に表示（実績の手がかり。`pomodoroCount` 合計・API 変更なし）。4 件以上は先頭 3 件 +「ほか N 件」
- ページ見出しは `PageHeader` パターン（englishLabel "Calendar"）。月ナビは action 側のピル（「YYYY年 M月」+ ‹ ›。今日ジャンプボタンは不要と判断し廃止）
- **詳細ドロワー（`CalendarDetailDrawer`・閲覧専用）**: タスクチップのクリック → タスク詳細（ゴール / 状態 / 時間 / 見積 / 実績ポモ・作業時間 / 説明）。日付番号 or「ほか N 件」のクリック → その日の全タスク一覧（Google カレンダーの +N more 方式。**各行にタイトル・時刻・ゴール・実績/見積ポモ**を表示し、一覧だけで大半の用が足りる情報量に。件数が多い日はドロワー内で縦スクロール）→ 行クリックで詳細へ（一覧へ戻るリンク付き）。モバイルはボトムシート / PC は右ドロワー（共通 `Drawer`）

### データ取得（API）

- 月内タスク: `GET /api/tasks/calendar?from=<グリッド先頭>&to=<グリッド末尾>`（既存 API を流用。サーバ変更なし）。グリッドの 42 日範囲を `from`/`to` に渡す
- ゴール: `GET /api/goals`（ゴール色の解決用）
- インボックス（`scheduledDate === null`）は API が返すがクライアントで除外し、`scheduledDate` 持ちのみ日別に振り分ける（閲覧専用）
- 月移動（前/次/今日）で範囲が変わると再取得（`keepPreviousData` でちらつき防止）

### 構成

- 配置は `src/components/pages/tasks/calendar/`（tasks ドメイン）。index（Container）/ presenter パターン
- 部品は `ui/`（`CalendarHeader` / `MonthGrid` / `DayCell`）、月グリッド算出ロジックは `shared/month-grid.ts`（`getMonthAnchor` / `addMonths` / `buildMonthGrid` / `formatMonthLabel` / `isSameMonth`）に凝集

---

## ゴール一覧（`/goals`）— 実装済み

ゴールの一覧・作成・編集・削除を行うページ。各ゴールの詳細は詳細ページ（`/goals/:id`）で表示する。

### 構成

- index/template/presenter パターン。`/api/goals`（一覧）+ 作成/更新/削除のみを使用し、統計 API には依存しない
- フィルター pills: 進行中 / 完了 / アーカイブ / すべて（モバイルは「進行中」「完了」の2つ）。各 pill に件数バッジ
- ゴールカード（シンプル）: カラーラベル付きゴール名 + ステータスチップ + 期間（期日の緊急度で色分け、未設定時は「期間未設定」）+ 説明（2行省略）。カード全体が詳細ページ（`/goals/:id`）へのリンク（オーバーレイ `Link`）で、編集/削除ボタンはリンクより前面に出して個別に動作させる
- 今週/累計ポモドーロ等の集計は表示しない
- 0 件時は EmptyState（ゴール作成 CTA）、読み込み中は PageLoading、取得失敗時は EmptyState（エラー）

### デザイン

- フィルター pills: アクティブ `bg-primary text-white` / 非アクティブ `bg-muted text-muted-foreground`
- ステータス: `text-primary`（進行中）/ `text-muted-foreground`（完了・アーカイブ）

---

## ゴール詳細（ページ）— 実装済み

1 つのゴールの詳細と、そのゴールに紐づくタスク一覧を表示するページ（`/goals/:id`）。ゴール一覧のカードをタップして遷移する。編集・削除・タスク追加に加え、タスクカードをタップするとタスク詳細ドロワーが開き、タスクの編集・完了切替・削除ができる。

### 構成

- `components/pages/goals/detail/` に凝集（index=Container=`GoalDetailPage` / template / detail・update・delete・create-task・task-detail 操作）
- `src/pages/(authenticated)/goal-detail.tsx` が `useParams` で `id` を取り出し `<GoalDetailPage id={id} />` を呼ぶ薄い shell。ルートは `/goals/:id`
- 使用 API:
  - `GET /api/goals/:id`（ゴール取得）
  - `GET /api/tasks?goalId=:id`（ゴールに紐づくタスク取得）
  - `PATCH /api/goals/:id`（ゴール編集。一覧と共有の `GoalFormModal` を再利用）
  - `DELETE /api/goals/:id`（ゴール削除。`window.confirm` 後に実行 → `/goals` へ遷移。一覧は `goalKeys.lists()` invalidate で更新）
  - `POST /api/tasks`（タスク追加。`create-task/` 操作配下に凝集。成功時に `goalKeys.tasks(id)` と `taskKeys.lists()` を invalidate）
  - `PATCH /api/tasks/:id`（タスク編集・完了切替。`task-detail/` 操作配下に凝集）
  - `DELETE /api/tasks/:id`（タスク削除。同上）
- ヘッダー（`GoalDetailHeader`）: ゴールカラーのグラデーションヒーロー。ステータスバッジ + ゴール名 + 説明 + 期間（期日超過時は「期日超過 ·」を前置）+ メトリクス2列（完了タスク `完了/全体`、進捗 `%`。タスク未取得時は「—」）+ 編集/削除ボタン（白半透明）
- 先頭に「ゴール一覧」へ戻るリンク。ゴール取得失敗・不存在は EmptyState + 一覧へ戻るリンク
- タスクセクション: タスク追加ボタン（一覧があればセクションヘッダー、0 件なら空状態内）+ タスク一覧（`GoalTaskList`。カード行＝クリック可能なボタン。完了は取り消し線 + 半透明、`priority === "high"` は `PriorityBadge`、`scheduledDate` を表示）
- タスク追加: `TaskFormModal`（`create-task/ui/`）。タスク名（必須）+ 日付 + 説明 + 優先トグル。goalId は詳細側で固定注入するためフォームにゴール選択はない
- ゴール取得中は PageLoading。タスクは取得中/失敗/0 件をセクション内で個別表示

### タスク詳細ドロワー（task-detail）

タスクカードをタップすると右（モバイルは下）からスライドして開く編集ドロワー。Container（`GoalDetailPage`）が `selectedTaskId` + `isTaskDrawerOpen` を保持し、表示中のタスクは取得済み `tasks` から id で導出する（更新後の再取得結果が即反映される）。

- 構成: `task-detail/ui/TaskDetailDrawer`（presenter 兼 UI）+ `task-detail/hooks/`（`useUpdateGoalTask` / `useDeleteGoalTask`）+ `task-detail/api/tasks.ts`（`updateTask` / `deleteTask`）
- ドロワーは `hideHeader`。バックドロップ / Esc / 下スワイプ（モバイル）で閉じる。閉じるアニメーション中も `cachedTask` で中身を保持
- 編集項目: タスク名（blur で確定。空・変更なしは元へ戻す）/ 日付（`scheduledDate`。空でクリア）/ 優先度（`Select`。「なし」/「高」）/ 説明（blur で確定。空は `null`）
- 完了切替: 「完了にする」/「未完了に戻す」ボタン → `status` を `done`/`todo` で `PATCH` し、ドロワーを閉じる
- 削除: 「タスクを削除」ボタン → `window.confirm` 後に `DELETE` → ドロワーを閉じる
- 更新・削除成功時に `goalKeys.tasks(id)` と `taskKeys.lists()` を invalidate。`GoalFormModal` / `TaskFormModal` はネイティブ `<dialog>`（top layer）なのでドロワーより前面に出る
- **ポモドーロ・開始/終了時刻・ゴール選択は持たない**（タスク画面のタスク詳細ドロワーとの差分）

### スコープ注記

- ゴール単位の集計 API（消化ポモドーロ等）は新スタックに未提供のため、詳細でも集計は表示しない。進捗メトリクスはタスクの完了数から算出
- ポモドーロ開始ボタンは未実装（後述「ゴール詳細ページのポモドーロ開始ボタン」参照）

---

## 設定（`/settings`）— 実装済み

プロフィール・週間目標・通知・アカウントを管理するタブ型ページ。

### 構成

- index/template/presenter パターン。タブ（profile / weekly-goal / notification / account）を Container（`index.tsx`）の `useState` で切替え、template が PageHeader + タブナビ + アクティブセクションを配置
- 使用 API は新スタックの設定エンドポイントのみ:
  - `GET /api/settings/profile`（プロフィール取得）
  - `PATCH /api/settings/profile`（名前更新）
  - `PATCH /api/settings/weekly-goal`（週間目標更新。`applyFrom: this_week` を送信）
  - `DELETE /api/settings/account`（論理削除 → クライアントは続けてサインアウト）
  - 通知タブの登録は `POST /api/push-subscriptions`（FCM トークン登録。`registerPushSubscription` 経由）
- タブナビはモバイル横スクロール下線タブ / デスクトップ縦ナビのレスポンシブ
- 旧スタックにあった「セキュリティ（パスワード変更）」「ポモドーロ作業時間」タブは新 API 未対応のため未実装

### 各セクション

- **プロフィール**: アバター（名前頭文字）+ 名前 / メール / 登録日を表示。名前編集フォーム（valibot + react-hook-form、1〜50文字、未変更時は保存無効）
- **週間目標**: `GoalNumberInput`（`−`/`+` と数値入力、1〜50回）。現在の目標を表示し、変更時のみ保存可。`profile.weeklyPomodoroGoal` を参照
- **通知**: デスクトップ通知トグル + ブラウザ許可状態の表示 + サウンドトグル。設定は `useNotificationSettings`（localStorage 永続化）で管理。通知 ON 時は「永続化 → `Notification.requestPermission()` → 許可されたら `registerPushSubscription()`（FCM トークン登録）」を Container が順に制御する。granted/denied/default/unsupported に応じた状態メッセージを表示
- **アカウント**: ログアウト（`useAuth().signOut` → `/login`）+ アカウント削除（確認モーダル → 削除後にサインアウト）

> 週途中の `applyFrom`（来週から/今週から）切替え用の確認モーダルは未実装（Issue #434 の範囲）。現状は常に今週から適用する。

---

## 週次レビュー（`/review`）— 実装済み

ポモドーロ実績にフォーカスした週次レポートページ。**1 画面の週ナビゲーター**で、ヘッダーの週セレクタ（◀ ▶）で前後の週を行き来する。

> **スコープ注記**: 新スタック（Phase 3）の `GET /api/weekly-reviews` は「対象週 1 週分」の集計（`review` / `prevWeekSummary` / `stats` / `navigation`）を返す。旧スタックにあった「月別グループ化の一覧」「`/review/[id]` 詳細」「タスク別ポモドーロランキング」「見積もり精度」は新 API が提供しないため実装しない。`start` 省略時はサーバが「直前の完結週」を返す。

コンテナは `max-w-7xl`（ワイド画面でも余白が間延びしない）。ヘッドライン・成長レーダー hero は全幅、その下を 2 カラム（左 = 4 チャート / 右 = ひとことメモ）に分け、**メモは `lg:sticky` で追従**する。

```
+------------------------------------------------------------+
|  Reviews / 週次振り返り                    ◀ 4/13〜4/19 ▶  |  PageHeader + WeekSelector
+------------------------------------------------------------+
|  集中時間は先週より +1h 40m。水曜が最も乗っていた一週間。      |  ヘッドライン文（テンプレ生成）
+------------------------------------------------------------+
|  GROWTH RADAR 88/100   |  今週の読み解き                    |  GrowthRadarSection（hero・Warm Orange グラデ）
|  [五角形レーダー]        |   集中量 100 …（軸別 5 行の解説）    |    軸名 hover で tooltip（意味・算出式）
|  （頂点にラベル+スコア）  |   [集中率 85% KPI ミニ]            |
|  ── band-stats: 合計ポモ / 合計時間 / 最長連続稼働 ──        |    前週比 + スパークライン / 稼働日ドット
+----------------------------+-------------------------+
| 曜日別ポモ数  | ゴール別内訳 |                         |
+-------------+-------------+   ひとことメモ            |  ← 右レール（lg:w-[400px] / lg:sticky 追従）
| 時間帯別     | 集中度の分布 |   (textarea + 保存)       |
+-------------+-------------+                         |
|            来週の計画を立てましょう →（グラデ CTA）           |  /plan への導線
+------------------------------------------------------------+
```

### 機能

- 週セレクタ（◀ ▶）: `navigation.prevWeekStart` / `nextWeekStart` で前後の週へ。端は disabled
- **ヘッドライン文**: 前週差分 + 最多曜日からテンプレ生成（`shared/insights.ts` の `generateHeadline`。LLM 不要。**敬語**「集中時間は先週より 1h 40m 増えました。水曜日が最も集中できた一週間でした。」。前週なし/記録ゼロ週のフォールバックあり）
- **成長レーダー hero（Issue #553）**: 1 週間を 5 軸（集中量 / 継続 / 集中度 / 安定 / 目標傾注）の 0-100 スコアで一望。レーダー左（Recharts `RadarChart`・頂点に軸ラベル+スコア）+ **今週の読み解き**右（軸別 5 行のテンプレ解説 = `generateAxisInsights`。軸名 hover で意味・算出式の tooltip）+ **KPI ミニ ×3（集中率・予定消化率・見積り精度）** + **band-stats**（合計ポモ / 合計時間 / 最長連続稼働。前週比 + スパークライン / 稼働日ドット）。全指標を既存 `WeekSummary` / `WeekStats` から算出（API 変更なし。算出は `shared/radar.ts`。算出式は下記「データ算出仕様」が正）
- **廃止済み**: サマリーカード（band-stats に統合）/ ストリークバッジ（band-stats に統合）/ 集中率セクション（hero の KPI ミニ + 読み解き「安定」行に統合）— いずれも #553 の重複排除
- 4 チャート（2×2）: **曜日別ポモドーロ数 = Recharts BarChart**（軸・グリッド・ツールチップ・ピーク日強調・値ラベル）/ **ゴール別内訳 = Recharts ドーナツ**（中央に合計・ゴール色・凡例）/ 時間帯別の集中分布（CSS ロリポップ維持・最多スロット = ゴールデンタイム）/ 集中度分布（CSS セグメント維持）。各 SectionCard は**色付きアイコンチップ + 説明文付きヘッダー**に統一
- **計画 vs 実績（PlanVsActualSection・#553 Stage 4）**: ゴール別の弾丸グラフ（実績/計画 + ✓100%↑/△50%↑/✕ の記号）。計画 = その週に scheduledDate を持つ見積つきタスクの見積合計、実績 = 計画タスクを週内に実行した完了ポモ。見積つき計画がない週は /plan への案内
- **/insights 導線**: CTA 直下に「推移レポート（/insights）で長期の伸びを見る →」リンク
- ひとことメモ（`reflectionNote.memo` を編集・保存。`PATCH /api/weekly-reviews` で upsert。週切替で下書きリセット）
- Empty State: TimeEntry が 1 件も無い（`review === null`）とき「振り返りの旅はここから」

### デザイン

- 全コンポーネントで "Warm Orange" デザインシステムに統一
- チャートは shadcn Charts 相当の薄いラッパー（`@shared/components/ui/Chart`、Recharts 3 系）+ `--chart-1..5` の data viz パレット（globals.css。`--chart-1` = ブランド orange、dark で明度アップ）。Nivo / Tremor / Chart.js は不採用（追加依存ゼロ）
- hero バンド: デザインシステム §5-2 のヒーローグラデ（`from-primary/15 via-primary/5 to-background`）。当初の暗色案はユーザーフィードバックで Warm Orange に変更（2026-06-10）
- ヘッドライン: `border-l-4 border-l-primary` の左アクセントカード
- 週セレクタ: `border bg-card rounded-full` + `PiCaretLeftBold` / `PiCaretRightBold`
- SectionCard: `rounded-2xl border bg-card`
- CTA: `from-primary to-orange-400` のグラデーション大型ピルボタン（hover で矢印スライド）
- レイアウト: コンテナ `max-w-7xl`。本文は `lg:flex-row` の 2 カラム（左 = 4 チャート `flex-1` / 右 = メモ `lg:w-[400px]`）。メモは `lg:sticky lg:top-8 lg:self-start` でスクロール追従。ヘッドライン・レーダー hero は 2 カラムの上に全幅で配置

### コンポーネント構成（index/template/presenter）

```
src/components/pages/review/
├── index.tsx                       # Container: 週 state + useAuth（週間目標）+ useGetWeeklyReview + useUpsertReviewNote
├── template.tsx                    # Layout: PageHeader + WeekSelector + ローディング/Empty 振り分け（React.memo）
├── shared/queryKeys.ts             # reviewKeys（["weekly-reviews", "week", start]）
├── shared/radar.ts                 # 成長レーダー 5 軸の正規化（純粋関数 + コロケーションテスト）
├── shared/insights.ts              # ヘッドライン + 軸別読み解きのテンプレ生成（純粋関数 + テスト）
└── components/
    ├── week/                       # 週ビュー（取得）
    │   ├── presenter.tsx           #   ヘッドライン + GrowthRadarSection + 4 チャート + MemoSection + CTA を集約
    │   ├── api/weeklyReviews.ts    #   fetchWeeklyReview
    │   ├── hooks/useGetWeeklyReview.ts  # useQuery（keepPreviousData で週切替のちらつき防止）
    │   └── ui/                     #   WeekSelector, GrowthRadarSection, SectionCard,
    │                               #   DailyPomodoroSection, GoalBreakdownSection, FocusLevelSection,
    │                               #   TimeOfDaySection, MemoSection
    └── update/                     # メモ upsert（更新）
        ├── api/weeklyReviews.ts    #   upsertReviewNote
        └── hooks/useUpsertReviewNote.ts  # useMutation（成功時 reviewKeys.weeks() を invalidate）
```

### データ算出仕様（Source of Truth）

すべて `GET /api/weekly-reviews` の既存データ（`WeekSummary` / `WeekStats`）+ セッションの `weeklyPomodoroGoal` から算出する（**API / DB 変更なし**）。スコアは 0–100 に丸め（`Math.round` + clamp）。実装は `shared/radar.ts`（テスト付き）。

#### 成長レーダー 5 軸

| 軸 | 意味 | 算出式 | 使用データ | エッジケース |
|---|---|---|---|---|
| 集中量 | 週の集中の総量が目標に届いたか | `完了ポモ ÷ 週間目標 × 100` | `summary.pomodoroCount`, `user.weeklyPomodoroGoal` | 目標未設定は分母 **25**（`FALLBACK_WEEKLY_GOAL`）。100 超はクランプ |
| 継続 | 毎日続けられたか | `稼働日数 ÷ 7 × 100` | `summary.activeDays` | — |
| 集中度 | 集中の質 | `Σ(weight × count) ÷ Σcount`（high=100 / medium=60 / low=30） | `stats.byFocusLevel` | 全 count 0 → 0 |
| 安定 | 中断されずやり切れたか | `100 − interruptionRate` | `stats.interruptionStats` | セッション 0 件の週は 0（無データを満点にしない） |
| 目標傾注 | 集中がゴールに向いていたか | `ゴール紐付きポモ ÷ 全ポモ × 100` | `stats.byGoal` | ポモ 0 → 0。未分類判定は `goalName === "未分類" && goalColor === null` |

- **総合スコア** = 5 軸の単純平均（四捨五入）
- **集中率 KPI** = `100 − interruptionRate`。**「安定」軸と同値**（KPI 側は完了/中断の内訳を添えて文脈を変える）
- **band-stats** = `summary.pomodoroCount` / `summary.totalMinutes`（前週比 = `prevWeekSummary` との差分）/ `stats.maxStreak`。スパークラインは `byDayOfWeek` の日別値、稼働日ドットは `count > 0` の 7 フラグ

#### 計画サマリー（`planSummary`・API: weekly-reviews レスポンスに追加）

| 項目 | 算出 | 備考 |
|---|---|---|
| `plannedPomodoros` | その週に `scheduledDate` を持つ**見積つき**タスクの `estimatedPomodoros` 合計 | 見積なしタスクは全項目の対象外 |
| `plannedDonePomodoros` | 計画タスクを**計画週内に実行**した完了ポモ数 | 予定消化率 = done ÷ planned（hero KPI） |
| `estimateAccuracy.accuracyScore` | `100 − avg(\|実績 − 見積\| ÷ 見積 × 100)`（タスク単位・0 未満は 0） | 見積つき計画なしは null |
| `estimateAccuracy.biasPercent` | `(Σ実績 − Σ見積) ÷ Σ見積 × 100` | 正 = 見積より多く実行 / 負 = 見積に未達 |
| `byGoal` | ゴール別の planned/done（見積合計の降順・未紐付けは「未分類」） | 計画 vs 実績セクションの素材 |

実装: `server/_logic/weekly-reviews/aggregate-plan-summary.ts`（テスト付き）

#### 文言生成（テンプレ・LLM 不要。`shared/insights.ts`）

- **ヘッドライン（敬語）**: 「集中時間は先週より {Xh Ym} 増えました/減りました。{最多曜日}曜日が最も集中できた一週間でした。」前週なし → 初週メッセージ / 記録ゼロ週 → 再スタート文言
- **読み解き（軸別 5 行）**: 集中量 =「完了 {N} ポモで週間目標（{G}）を達成/まで残り {X}。先週より {±D}」/ 継続 =「{N}/7 日稼働。空白は{曜日}」（空白 4 日以上は省略）/ 集中度 =「high が {P}%。ゴールデンタイムは{朝/昼/夜/深夜}」/ 安定 =「中断は {N} 件（{理由上位2件}）」（0 件は称賛）/ 目標傾注 =「{全}ポモ中 {紐付き} がゴール紐付き（未分類 {N}）」
- **tooltip**: 軸名 hover で意味 + 算出式（`GrowthRadarSection` の `AXIS_DESCRIPTIONS`。CSS group-hover）

#### スコープ外

- 推移・比較・累積・AI コーチは `/insights`（#554）のスコープ。主観評価（1–5 自己採点）は不採用（2026-06-10）。時間帯・集中度チャートの Recharts 化は現 CSS デザインで十分なため見送り

### API

- `GET /api/weekly-reviews?start=YYYY-MM-DD` — 対象週（省略時は直前の完結週）の集計・前週サマリー・統計・前後ナビを返す
- `PATCH /api/weekly-reviews` — `weekStartDate` をキーに `nextAction` / `memo` を upsert（現状 UI はメモのみ編集）

---

## インサイト（`/insights`）— 推移レポート・実装済み

「長期で伸びてる？」に答える**推移レポート**（Issue #554）。/review = 単週、/insights = 時系列、の役割分担。設計の参考はビジュアルモック `growvie-insights-report.html`。**v1 は全機能をゲートなしで開放**（Pro ペイウォールは #551 実装時に後付け。本番ユーザーが自分だけのため）。

### レイアウト

```
+---------------------------------------------+
|  Insights / 推移レポート                       |  PageHeader
+---------------------------------------------+
|  ストリーク Hero（オレンジグラデ）              |
|  現在の連続 / 最長連続 / 累計ポモドーロ + 応援   |
+---------------------------------------------+
|  期間のサマリー    [直近4週|3ヶ月|今年|全期間]  |  PeriodFilter（ピル）
+---------------------------------------------+
|  成長サマリー                                  |  GrowthSummarySection
|  [合計ポモ][合計時間][アクティブ日][予定消化率]  |    期間合計 stat ×4
|  [直近週 vs 前週の2枚重ね]  軸別スコア + 増減   |    + レーダー比較
+---------------------------------------------+
|  予定消化率の推移（週次折れ線）                  |  PlannedRateTrendSection
+---------------------------------------------+
|  ゴール別 累積投資と達成予測                    |  GoalInvestmentSection
+---------------------------------------------+
|  月別サマリー（テーブル）                       |  MonthlySummaryTable
+---------------------------------------------+
```

### 機能

- **期間フィルタ**: 直近4週（既定）/ 3ヶ月 / 今年 / 全期間（直近 104 週まで。API の最大 106 週ガード内）。`shared/period.ts` の `getPeriodRange` が from/to に変換
- ストリーク Hero: 現在の連続記録・最長連続記録・累計ポモドーロ数 + 応援メッセージ（既存を維持）
- **成長サマリー（GrowthSummarySection）**: 期間合計 stat（合計ポモ / 合計集中時間 / アクティブ日 / 予定消化率 = Σ計画消化 ÷ Σ見積。計画なしは「—」）と、範囲の直近週 vs 前週のレーダー 2 枚重ね（直近週 = orange 実線、前週 = 破線グレー）+ 軸別スコアと増減（▲/▼）を 1 セクションに集約。5 軸の算出は /review と同一の `computeGrowthRadar`（**`@shared/lib/radar` に昇格**。画面間 import 禁止のため shared/lib へ移動・テスト同伴）。凡例は週開始日ベース（「6/7 週」等。今週が無記録でも壊れて見えないように）
- **予定消化率の推移**: `plannedDonePomodoros ÷ plannedPomodoros` の週次折れ線（Recharts LineChart）。計画のない週は欠測（connectNulls）。見積つき計画が 1 つもない期間は案内文
- **ゴール別 累積投資と達成予測**: 累積完了 / 見積合計の進捗バー（ゴール色）+ 予測（残り ÷ 直近 4 週ペースで「あと N 週で達成」。投資ゼロは /plan への nudge、見積なしは案内）。**直近の投資が活発な順にソートし上位 5 件 + 残りは `<details>` 折りたたみ**（ゴール増加時の一覧性対策）
- 月別サマリー（テーブル）: 既存を維持（`monthlySummary` が空なら非表示）
- Empty State: `totalPomodoros === 0` のとき「まだデータがありません」
- 旧「トータルの記録 / 今週の記録」StatCard 行は**廃止**（今週の数字は /review の役割。重複排除）

### データ取得（API）

- `GET /api/insights` → `{ data: InsightsSummary }`（ストリーク hero + 月別サマリー用。既存）
- `GET /api/insights/weekly-report?from=&to=` → `{ data: WeeklyReport }`（週バケットごとの summary / stats / 予定消化素材 + ゴール別累積投資）。`useGetWeeklyReport` は `keepPreviousData` + staleTime 5 分（期間切替のちらつき・再集計を抑制）

### 今後（#551 実装時）

- 期間フィルタの 3ヶ月以降・推移系セクションへの Pro ゲート、/review からの導線着地 = ペイウォール、エクスポート

---

## グローバル UI 要素

### サイドバー（認証済みエリア共通）

```
┌──────────────────┐
│  Growvie (ロゴ)  │
│                  │
│  ▶ Tasks         │  ← アクティブ時ハイライト
│    Goals         │
│    Calendar      │  ← 未実装（Redesign）
│    Reviews       │
│    Insights      │
│                  │
│  ─────────────── │
│  ⚙ Settings      │
│  👤 田中 健太     │
│  ↩ Logout        │
└──────────────────┘
```

- 幅: 240px（デスクトップ）、ハンバーガーメニュー（モバイル）
- アクティブページをハイライト
- 週次レビュー未読時にバッジ表示
- タイマー実行中はサイドバー下部にミニタイマー表示
- 段階解放: 機能キーベースで段階的に解放。未解放メニューはグレーアウト（クリック不可、ホバー/タップでツールチップに残り条件を案内）
  - ゴール: ポモドーロ3回 + タスク完了2個
  - 振り返り: ポモドーロ10回
  - インサイト: ポモドーロ10回

### ヘッダー（認証済みエリア共通）

```
┌──────────────────────────────────────────────────────┐
│  [ページタイトル]                        [タイマー]   │
└──────────────────────────────────────────────────────┘
```

- ページタイトルを左に表示
- タイマー idle 時: 何も表示しない（ポモドーロ開始はタスク画面のタスク詳細ポップオーバーから行う）
- タイマー実行中は右上に経過時間を常時表示（どのページからでも確認可能）
- タイマー表示をクリックで ExpandedPanel を表示

### タスク詳細ドロワー（TaskDetailPopover）

タスク画面のタスクカードをクリックすると表示されるドロワー。Momentio2 スタイルの2段階アニメーション（`mounted` → `visible`）を採用。

- **モバイル**: 画面下部からスライドアップするボトムシート（`max-h-[85dvh]`、`rounded-t-2xl`）
- **デスクトップ**: 右端からスライドインするサイドドロワー（`max-w-md`）
- `createPortal(... document.body)` でレンダリング（AppLayout の `overflow-hidden` を回避）
- 背景: 半透明オーバーレイ（`bg-black/40`）でクリック外閉じ
- ヘッダー: タイトル「タスク詳細」 + 編集ボタン + 閉じるボタン
- 表示内容: タイトル、ステータス/優先度バッジ、ゴール名、予定日・時間、締切、ポモドーロ数（実績/見積）、作業時間（合計）、完了日、説明
- フッターアクション: ポモドーロ開始/停止、完了/未完了トグル、タスク削除
- `pb-[env(safe-area-inset-bottom)]` で iPhone のホームバー領域に対応
- Escape キーで閉じる

### タイマーのグローバル性

**重要**: タイマーはアプリ全体で1つだけ動作する。
どのページにいてもタイマーの状態は維持され、ヘッダーに表示される。

```
タスク画面でタイマー開始
  → ゴール画面に移動してもタイマーは動き続ける
  → ヘッダーで経過時間を確認できる
  → クリックで ExpandedPanel を開く
```

### 中断モーダル（InterruptionModal）

作業中に「やめる」を押すと表示されるモーダル。中断した作業時間の記録と中断理由の追跡を行う。

```
+---------------------------------------------+
|  ⏹️                                          |
|  ポモドーロを中断しました                      |
|  N分 作業しました                             |
+---------------------------------------------+
|  作業時間を記録する              [トグル ON]    |
|                                              |
|  中断理由                                     |
|  [割り込み]  [自己中断]                        |
|  [会議]      [その他]                          |
|                                              |
|  [記録しない]          [記録して終了]           |
+---------------------------------------------+
```

- 作業中（`status === "working"`）の停止時のみ表示。休憩中の停止は即リセット
- 5分以上の作業はデフォルトで記録ON、5分未満はデフォルトOFF
- 記録時: `completed: false`, `focusLevel: "low"`, `interruptionReason` を設定した TimeEntry を作成
- 中断理由: `external`（割り込み）/ `self`（自己中断）/ `meeting`（会議）/ `other`（その他）
- toast 表示: 記録時「作業時間を記録しました（N分）」（success）、非記録時「記録せずに終了しました」（default）

### 完了モーダル（PomodoroCompletionModal）— UX改善済み

ポモドーロ完了時に表示されるモーダル。集中度評価に加え、達成感を高めるUXを提供。

- **紙吹雪エフェクト**: `canvas-confetti` でモーダル表示時に発火
- **今日の累計表示**: ヘッダーバッジに「今日 N 個目!」を表示（`todayPomodoroCount + 1`）
- **連続ストリーク**: 2連続以上で「🔥 N連続!」バッジを追加表示
- **休憩Tips**: 集中度ボタンの下に短い休憩アドバイスをランダム表示（「次の休憩では…」形式）
- **自動記録**: 60秒無操作で「普通」として自動記録

### 休憩中UI — UX改善済み

ExpandedPanel の休憩中表示を改善。

- **休憩Tips表示**: ステータスエリアに `BREAK_TIPS` からランダム1つ表示
- **残り30秒の予告**: `timeRemaining <= 30` で「もうすぐ作業再開です」に切り替え
- **スキップ警告**: スキップ時に `sonner` の toast で「休憩を取ることで次の集中力が上がります」表示

### ゴール詳細ページのポモドーロ開始ボタン

- `TaskListRow` にポモドーロ開始ボタン（`PomodoroStartButton`）を追加
- `task.status !== "done"` の場合のみ表示
- `goalColor` を `GoalDetailPage` → `TaskListSection` → `TaskListRow` で伝搬

### キーボードショートカット

AppLayout で `usePomodoroKeyboard` フックを使用し、全ページで有効化。

| キー | 動作 | 条件 |
|------|------|------|
| `Space` | 一時停止/再開トグル | 作業中（`status === "working"`）かつ input/textarea 非フォーカス |
| `Escape` | タイマー停止 | idle 以外のとき |

### グローバル401ハンドラー

全 API ラッパーが使う `throwApiError`（`src/external/api-client/error.ts`）に401検知を統合（[state-and-hooks.md](./state-and-hooks.md) 参照）。

- API レスポンスが `401` の場合、自動的に `/login` へリダイレクト
- リダイレクト時に toast で「セッションが切れました。再度ログインしてください」を表示
- 個別の API ラッパーでの401処理は不要

### エラーバウンダリ・404ページ

React Router の `errorElement` / catch-all ルートで提供する（本ファイル「ルーティング構造」節参照）。

| 定義箇所 | 用途 | 内容 |
|---------|------|------|
| ルートの `errorElement`（`<AppErrorBoundary>`） | グローバル / 認証済みエリアのエラーバウンダリ | エラーメッセージ + 再試行ボタン + タスク画面へのリンク |
| catch-all ルート（`path: "*"` → `<NotFoundPage>`） | 404ページ | メッセージ + ホームへ戻るリンク |

- エラー情報は `useRouteError()` で取得する
- loader / コンポーネントの throw は最寄りの `errorElement` で捕捉される

### モバイル対応（#80 / #81）

360px幅のモバイル端末でも快適に操作できるよう、以下のレスポンシブ対応を実施。

#### 基盤
- `h-screen` → `h-dvh`（iOS Safari のアドレスバー問題を解消）
- タスク画面ヘッダーのパディング・フォントサイズをモバイルファースト化

#### ExpandedPanel（ポモドーロタイマー詳細パネル）
- モバイル: `inset-x-3` で両端マージン自動幅、デスクトップ: `right-4 w-80`
- 円形タイマー: SVG に `viewBox` を追加し、コンテナサイズ（モバイル160px / デスクトップ200px）に追従
- CompactTimer ボタン: `min-h-[44px]` のタッチターゲット確保

#### TaskDetailPopover（タスク詳細ポップオーバー）
- モバイル: 画面下部に固定表示するボトムシート風レイアウト（`inset-x-0 bottom-0 rounded-t-xl`）
- デスクトップ: 従来通りカード右横に `position: fixed` で配置
- `pb-[env(safe-area-inset-bottom)]` で iPhone のホームバー領域に対応
- モバイル時は `translateY` アニメーション、デスクトップ時は `translateX` アニメーション
- アクションボタンに `min-h-[44px]` のタッチターゲット確保

#### DailyCalendarGrid（日別カレンダーグリッド）
- モバイル: Today + Done が画面内に収まり（各 `min-w-[45vw]`）、将来日列（各 `min-w-[40vw]`）は横スクロールで表示
- デスクトップ: 従来通り全列が均等幅で表示

#### GoalFormModal（ゴール作成/編集モーダル）
- 日付入力: モバイルで縦積みフル幅、デスクトップで横並び `w-40`

---

## オンボーディング（`/onboarding`）— 実装済み（Issue #435）

新規登録直後に表示する初回セットアップフロー。3 ステップで完了し、ユーザーを「最初のポモドーロ」まで導く。**Time to Value 5 分以内**を目標とし、業界平均 20-30% に対して完了率 50% 以上を目指す。

完了状態は `user.onboardedAt`（timestamp_ms。null = 未完了）で判定する。完了は `POST /api/onboarding` が `onboardedAt` + `weeklyPomodoroGoal` + `usagePurpose`（Step 1 の学習時間バケット）を一括更新し、ゴール指定があれば同一 batch で作成する（atomic）。

### 表示条件とリダイレクト

| 条件 | アクセス先 | 結果 |
|------|-----------|------|
| 未認証 | `/onboarding` | `/login` にリダイレクト |
| 認証済 + 未完了（`onboardedAt === null`） | `/tasks`, `/goals` 等 | `/onboarding` にリダイレクト |
| 認証済 + 未完了 | `/onboarding` | そのまま表示 |
| 認証済 + 完了済 | `/onboarding` | `/tasks` にリダイレクト |
| 認証済 + 完了済 | `/tasks`, `/goals` 等 | そのまま表示 |

実装箇所:
- `authedLoader`（`src/pages/(authenticated)/_layout.tsx`）— 認証チェック + `session.user.onboardedAt` 判定。未完了は `/onboarding` へ
- `onboardingLoader`（`src/pages/(onboarding)/_layout.tsx`）— 未認証は `/login`、完了済みは `/tasks`、未完了のみ Outlet を描画
- `/onboarding` ルート shell — `components/pages/onboarding/index.tsx`（Container）を描画するだけ
- 完了状態は Better Auth セッション（`session.user.onboardedAt`）で判定するため、状態取得用の GET エンドポイントは設けない

### Step 1: 学習時間を聞く

ポモドーロを知らないユーザーでも答えられる「時間」ベースの質問。回答に基づいて Step 2 の推奨値を計算する。

質問: 「1 週間にどれくらい学習しますか?」

| 選択肢 | サブテキスト | emoji | キー |
|--------|-------------|-------|------|
| 週 5 時間未満 | まずは少しずつ始めたい | 🌱 | `under5` |
| 週 5 - 10 時間 | 平日に毎日 1 - 2 時間ほど | 🌿 | `5-10` |
| 週 10 - 20 時間 | しっかり時間を確保している | 🌳 | `10-20` |
| 週 20 時間以上 | がっつり取り組んでいる | 🔥 | `over20` |

UI 要素: WizardCard（ヘッダ「STEP 1 / 3」）+ 4 択 `OptionCard`。**カードをタップすると即座に Step 2 へ進む**（「次へ」ボタンは持たない）。選択した学習時間に対応する推奨週間目標を裏で設定する。

### Step 2: 週間目標を設定する

週間ポモドーロ目標を 4 つのプリセットから選ぶ。**カードをタップすると即座に Step 3 へ進む**。Step 1 の回答に対応するプリセットに「推奨」バッジを表示する。ポモドーロの概念（1 = 25 分）をここで自然に学ぶ。

#### プリセットと推奨ロジック

| プリセット | 換算 | emoji | Step 1 の対応（推奨） |
|-----------|------|-------|----------------------|
| 5 ポモドーロ | 約 2 時間 / 週 | 🌱 | `under5` |
| 10 ポモドーロ | 約 4 時間 / 週 | 🌿 | `5-10` |
| 15 ポモドーロ | 約 6 時間 / 週 | 🌳 | `10-20` |
| 25 ポモドーロ | 約 10 時間 / 週 | 🔥 | `over20` |

UI 要素: WizardCard（ヘッダ「STEP 2 / 3」）+ 選択済みバッジ（学習時間）+ 4 つの `OptionCard`（プリセット。Step 1 対応分に「推奨」バッジ）+ 「← 戻る」。

### Step 3: 最初のゴールを作る（スキップ可）

ゴールを 1 つ作ることで「何のためにポモドーロをするか」を明確にする。

| 項目 | 仕様 |
|------|------|
| ゴール名 | 必須（スキップしない場合）。最大 100 文字 |
| カラー | 8 色から選択。デフォルトはオレンジ (`#f97316`) |
| サジェストチップ | 「英語学習」「プログラミング」「読書」「資格勉強」「デザイン」「ライティング」— タップでテキスト入力に反映。カスタム入力も可 |
| 「始める」押下 | `POST /api/onboarding`（goal あり）でゴール作成 + `onboardedAt` 更新 → 直接 `/tasks` へ遷移 |
| 「スキップして始める」押下 | `POST /api/onboarding`（goal なし）で `onboardedAt` 更新のみ → 直接 `/tasks` へ遷移（ゴール未作成） |

> 専用の完了画面（達成モーダル）は設けない。Step 3 の「始める / スキップ」押下で保存に成功したら、そのまま `/tasks` へ遷移する。

### デザイン・インタラクション

旧スタックのオンボーディングデザインを踏襲する。

- **tap-to-advance**: Step 1（学習時間）・Step 2（週間目標）は選択肢カードをタップした瞬間に次ステップへ進む（「次へ」ボタンを持たない）。Step 3 は名前入力が必要なため「始める / スキップ」ボタンで確定する
- **WizardCard**: 各ステップを「STEP X / 3」ヘッダ + ボディ + フッター（← 戻る）のカードに統一。進捗は WizardCard ヘッダで表現する（独立したプログレスドットは持たない）
- **StepTransition**: ステップ切替時にフェード + 横スライド（forward / backward）でアニメーション
- 背景は暖色グラデーション、選択済み内容は `SelectionBadges` で上部に表示

### コンポーネント構成

単一画面のため `template.tsx` は省略し、`index.tsx`（Container）→ `presenter.tsx` の構成にする。

```
src/components/pages/onboarding/
├── index.tsx                       # Container（hooks を呼び presenter に渡す。step / direction 管理）
├── presenter.tsx                   # 背景 + StepTransition で各ステップを描画
├── ui/
│   ├── WizardCard.tsx              # ヘッダ/ボディ/フッターのカード枠
│   ├── OptionCard.tsx              # タップ即選択カード（Step 1 / 2）
│   ├── StepHeading.tsx             # タイトル + サブタイトル
│   ├── SelectionBadges.tsx         # 選択済み内容のバッジ
│   ├── StepTransition.tsx          # ステップ切替アニメーション
│   ├── TimeQuestion.tsx            # Step 1（タップ即遷移）
│   ├── GoalRecommendation.tsx      # Step 2（週間目標プリセット・タップ即遷移）
│   └── FirstGoalSetup.tsx          # Step 3（始める / スキップで /tasks へ）
├── api/onboarding.ts               # completeOnboarding
├── hooks/
│   └── useCompleteOnboarding.ts    # useMutation
└── constants.ts                    # 学習時間バケット・週間目標プリセット・推奨値・カラー等

> 完了状態はセッション（`onboardedAt`）で判定するため、状態取得用の useQuery / GET API は持たない。
```

### 業界ベストプラクティス（参考）

| 項目 | 推奨値 | 根拠 |
|------|--------|------|
| ステップ数 | 3-7 ステップ | 20 ステップ以上で完了率が 30-50% 低下 |
| Time to Value | 5 分以内 | 最初の価値実感までの時間 |
| プログレスバー | 必須 | Notion: 完了率 55%（業界平均 20-30%） |
| スキップ可能 | 最終ステップのみ | 離脱防止と自由度のバランス |
| 状態保存 | サーバーサイド | デバイス横断で一貫した体験 |

### 段階的拡張（Stage 2 / 3、後日追加）

Stage 1（今回）の DB 設計（`onboardingMeta` JSON）は将来拡張に対応済み。後からフロントエンドの追加だけで実現可能。

#### Stage 2: ページレベルガイド

| ページ | パターン | 表示条件 | 内容 |
|--------|---------|---------|------|
| `/tasks` | Empty State + バナー | タスク 0 件 / 初回訪問 | タスク追加 → ポモドーロ → 記録の流れ |
| `/goals` | Empty State | ゴール 0 件 | ゴール作成の CTA |
| `/review` | Empty State + バナー | レビューなし / 初回 | レビュー自動生成の説明 |
| `/insights` | Empty State | `totalPomodoros === 0` | 「まだデータがありません」 |

実装方針: 各画面の `index.tsx`（Container）に `useDismissGuide` フックを追加 → `onboardingMeta.dismissed` に含まれていなければバナー表示 → 閉じた時に localStorage 即更新 + PATCH `/api/settings/profile`（楽観的更新）。

#### Stage 3: チェックリスト

| チェック項目 | 判定方法 | データソース |
|-------------|---------|-------------|
| 最初のタスクを作成した | `tasks.count >= 1` | API 計算 |
| 最初のポモドーロを完了した | `timeEntries.count >= 1` | API 計算 |
| 集中度を記録した | `timeEntries.where(focusLevel != null).count >= 1` | API 計算 |
| ゴールを作成した | `goals.count >= 1` | API 計算 |
| 週次レビューを確認した | `weeklyReviews.viewed >= 1` | API 計算 |

進捗は **API 計算（DB に保存しない）**。タスク / ポモドーロの実績から自動判定。

---

## 設定 — 週間ポモドーロ目標カード（計画中 / Issue #434）

設定画面 (`/settings`) 内に「週間ポモドーロ目標」カードを追加。

UI 要素:
- 「現在の目標」表示（例: `6 回 / 週（約 2 時間 30 分）`）
- プリセット 4 枚（ライト 2 回 / レギュラー 6 回 / しっかり 10 回 / カスタム）
- カスタム選択時: `+` / `−` ボタン + 大きな数字 + 換算時間チップ + 「1 日あたり約 X 回ペース」

### 週途中で目標を変更する場合

確認モーダルで適用タイミングを選択:

| 選択肢 | 動作 |
|--------|------|
| **来週から適用**（デフォルト） | `User.weeklyPomodoroGoal` のみ更新。今週の `WeeklyReview.goalSnapshot` は変更しない |
| **今週から適用** | `User.weeklyPomodoroGoal` を更新 + 今週の `goalSnapshot` も上書き |

「今週から適用」は達成率が変わるため、「今週はもっとやれる」と感じた時のための選択肢。デフォルトは「来週から」。

---

## Today — 週間目標バナー（計画中 / Issue #416 ベース）

`/tasks`（Today）のカレンダーヘッダー直下に折りたたみ式の週間目標バナーを表示。

### 折りたたみ時（デフォルト）

進捗ドット 7 つ（曜日分）+ プログレスバー + 「X / Y ポモドーロ」のミニマル表示。

### 展開時（クリックで開く）

詳細表示:
- 今週のポモドーロ数 / 目標
- 曜日別の達成状況
- 達成までの残数 / 達成済みの場合は「達成!」表示

### 状態パターン

| 状態 | 表示 |
|------|------|
| 未達成（途中） | 通常表示 + 進捗バー |
| 達成間近（残り 1 回など） | ハイライト + 「あと 1 回!」 |
| 達成済み | 緑色 + 「🎉 達成!」 + 超過分も表示（例: `8/6`） |
| 目標未設定 | 「目標を設定する」CTA + Settings へのリンク |

---

## 週次レビュー — 達成度別 4 パターン（計画中 / Issue #413-#414 ベース）

Review 詳細ページ (`/review/[id]`) の冒頭に「週間目標達成セクション」を追加。`WeeklyReview.goalSnapshot` を基準に達成率を計算し、4 パターンに分岐。

### パターン A: 達成 🎉（100% 以上）

- ヘッダー: 🎉 + 「目標達成！」（緑）
- 表示: `X / Y ポモドーロ（達成率 Z%）`
- 称賛メッセージ + 来週への提案

### パターン B: 惜しい 💪（50〜99%）

- ヘッダー: 💪 + 「惜しい！あと少し」（黄）
- 表示: `X / Y ポモドーロ（達成率 Z%）`
- 「あと N 回で達成だったね」+ 来週の改善ヒント

### パターン C: 来週がんばろう 🌱（50% 未満）

- ヘッダー: 🌱 + 「来週がんばろう」（赤）
- 表示: `X / Y ポモドーロ（達成率 Z%）`
- 「今週は忙しかったかな？」+ 目標下方修正の提案（3 週連続未達なら強めに）

### パターン D: 目標未設定

- アイコン: 🎯
- メッセージ: 「週間目標を設定してみましょう。目標を設定すると、毎週の達成状況が確認できます」
- CTA: 「目標を設定する →」（Settings へ）

### 達成判定ルール

| 達成率 | ラベル | 絵文字 | カラー |
|--------|--------|--------|--------|
| 100% 以上 | 目標達成！ | 🎉 | green |
| 50〜99% | 惜しい！あと少し | 💪 | yellow |
| 50% 未満 | 来週がんばろう | 🌱 | red |

---

## 週次レビュー — 週次インサイトセクション（計画中 / Phase 1）

Review 詳細ページの達成セクション直下に、データから自動生成されたインサイトカードを最大 4 枚表示。

### 生成ルール（既存 stats から導出）

| データソース | 条件 | 生成インサイト | 優先度 |
|-------------|------|---------------|--------|
| `byDayOfWeek` | count === 0 の曜日が 2 日以上連続 | 「○〜○が空白」→ その曜日に 1 回入れる提案 | 1 |
| `byDayOfWeek` | アクティブ日が先週比で増減 | 「5 日間アクティブ（先週比 +1 日）」 | 4 |
| `byGoal` | 特定ゴールの割合が 80% 以上 | 「○○ に集中、△△ は 0 回」→ 分散提案 | 2 |
| `byGoal` | 0 回のゴールがある | 「忙しい週は 1 つに絞るのも手」 | 5 |
| `byFocusLevel` | 「深い集中」の割合が先週比で変化 | 「集中度 75%（先週比 +10%）」→ 質のフィードバック | 3 |
| `interruptionStats` | 中断率が 20% 以上 | 「中断率 25%」→ 環境改善の提案 | 6 |
| 達成率の履歴 | 3 週連続で 50% 未満 | 「目標を下げてみませんか？」→ 目標調整提案 | 7 |
| 達成率の履歴 | 3 週連続で 120% 以上 | 「目標を上げてもいいかも」→ 成長提案 | 7 |

**表示ルール**: 最大 3〜4 件。データ不足（初週など）は表示しない。2 週目以降で先週比が出せるようになったら表示開始。

### データ連動メモ（L2 / Phase 1）

メモ欄の上にデータから生成したヒントを表示（フォーマットは強制しない）:

```
+------------------------------------------+
| 今週のデータから（参考にどうぞ）          |
| ・火曜が最集中日（7回 / 高集中率86%）     |
| ・午後の中断率が午前の2倍                |
| ・英語学習に全体の82%の時間              |
+------------------------------------------+
| [自由記述メモ]                           |
+------------------------------------------+
| ネクストアクション                       |
| [自由記述]                               |
+------------------------------------------+
```
