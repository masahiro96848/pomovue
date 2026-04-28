# Pomovue プレリリースレビュー v2

## 概要

v1 レビュー（バグ・エッジケース中心）を踏まえ、サービス全体を**ユーザー体験・セキュリティ・コード品質・振り返り機能**の観点から精査した。
Issue 化を前提に、課題・改善点・解決策を具体的にまとめる。

**対象スタック:** Next.js 16 (App Router) / TypeScript / Prisma 7 / Supabase Auth / Tailwind CSS v4

---

## 検出事項サマリー

| カテゴリ | 件数 | 主な影響 |
|----------|------|----------|
| UI/UX 文言・訴求 | 6 | ユーザーへの印象・理解度 |
| モバイル・レスポンシブ | 7 | スマホでの操作性・快適さ |
| セキュリティ | 5 | 攻撃耐性・データ保護 |
| コード品質・可読性 | 8 | 保守性・型安全性・規約遵守 |
| 振り返り機能 | 5 | コアコンセプトの完成度 |

---

## A. UI/UX 文言・訴求の改善

### A-1. 英語と日本語の混在を統一する

**現状:**
ランディングページやダッシュボード内で英語と日本語が混在している。

| 箇所 | 現在の文言 | 問題 |
|------|-----------|------|
| HeroSection (L126付近) | `TODO`, `IN PROGRESS`, `DONE` のラベル | 日本語ユーザーに唐突 |
| FeatureSection (L233付近) | 機能説明内の英語用語 | 日本語コンテキストの中で浮く |
| 設定ページ ProfilePresenter (L82) | `"Profile"` (見出し) | 他のページは日本語見出し |

**解決策:**
- ステータスラベル: 日本語表記に統一（`未着手` / `進行中` / `完了`）
- 見出し: 全ページで日本語に統一（`"Profile"` → `"プロフィール"`）
- 固有名詞（Pomovue, Pomodoro）はそのまま維持

---

### A-2. エラーメッセージをより親切に

**現状:**
全エラーメッセージが `"〜に失敗しました"` の定型パターンで、原因や次のアクションが分からない。

```
現在: "タスクの移動に失敗しました"
現在: "ゴールの削除に失敗しました"
現在: "ログインに失敗しました"
```

**影響:** ネットワークエラー・権限エラー・サーバーエラーの区別がつかず、ユーザーが対処できない。

**解決策:**
- エラー種別に応じたメッセージ分岐を導入
  - ネットワーク: `"通信に失敗しました。接続を確認してもう一度お試しください"`
  - 認証切れ: `"セッションが切れました。再度ログインしてください"`（既存の401ハンドラと統合）
  - サーバー: `"一時的な問題が発生しました。しばらくしてからお試しください"`
- `showErrorToast` にエラーコード分岐ロジックを追加

---

### A-3. 空状態メッセージに行動を促す温かみを追加

**現状:**
空状態のメッセージは機能的だが、やや事務的。

| 画面 | 現在 | 改善案 |
|------|------|--------|
| ゴール一覧 | `"まだゴールがありません"` | `"最初の一歩を踏み出しましょう"` |
| インサイト | `"まだデータがありません"` | `"ポモドーロを3回記録すると、あなたの集中パターンが見えてきます"` (既存で良い) |
| 週次レビュー | `"レビューはまだありません"` | `"最初の1週間を記録すると、振り返りの旅が始まります"` |

**解決策:**
- EmptyState コンポーネントのメッセージを見直し、行動への誘導を強化
- 各画面で「次にやること」が明確になるコピーに変更

---

### A-4. トースト通知の表現を自然にする

**現状:**
`"〜を完了にしました"` という表現がやや不自然。

| 現在 | 改善案 |
|------|--------|
| `"タスクを完了にしました"` | `"タスクを完了しました"` |
| `"ゴールを完了にしました"` | `"ゴールを完了しました"` |
| `"マイルストーンをクローズしました"` | `"マイルストーンを完了しました"` |

**解決策:**
- `"〜を完了にしました"` → `"〜を完了しました"` に統一
- `"クローズ"` → `"完了"` に統一（技術用語を避ける）

---

### A-5. ランディングページの訴求文をよりやさしく

**現状:**
ランディングページの文言は全体的に良質だが、一部のセクションで「機能説明」が強く、ユーザーの感情に寄り添う部分が弱い。

**改善ポイント:**
- PainSection: `"こんな経験、ありませんか？"` は良い。その後の説明をもう少し共感寄りに
  - 現在: `"時間管理ツールは世の中にたくさんある。でも「振り返って改善する」仕組みがないと、同じ毎日の繰り返し。"`
  - 改善案: `"時間管理ツールはたくさんあるけど、使い続けても「なんとなく変わらない」。それは、振り返る仕組みがないから。"`
- PhilosophySection: 現在の `"「忙しい」を「充実している」に変える。"` は秀逸。維持

---

### A-6. フォームのプレースホルダーの統一

**現状:**
プレースホルダーの書式が統一されていない。

| ファイル | 現在 | 形式 |
|---------|------|------|
| GoalFormModal | `"例：仕事・個人・学習"` | 例形式 |
| TaskFormModal | `"例：資料を作成する"` | 例形式 |
| LoginFormPresenter | `"パスワードを入力"` | 説明形式 |
| ProfilePresenter | `"山田 太郎"` | 直接例形式 |

**解決策:**
- 全プレースホルダーを `"例：〜"` 形式に統一
- `"パスワードを入力"` → `"例：8文字以上のパスワード"`
- `"山田 太郎"` → `"例：山田 太郎"`

---

## B. モバイル・レスポンシブの改善

### B-1. タッチターゲットサイズの統一（44px 基準）

**現状:**
Apple HIG / Material Design の推奨最小タッチターゲット（44px）を下回るコンポーネントが多数ある。

| コンポーネント | ファイル | 現在のサイズ | 問題 |
|--------------|---------|-------------|------|
| Button (default) | `shared/components/ui/Button.tsx` L20 | `h-9` (36px) | 推奨未満 |
| Button (sm) | 同上 L21 | `h-8` (32px) | 推奨未満 |
| Button (icon) | 同上 L24 | `size-9` (36px) | 推奨未満 |
| Input | `shared/components/ui/Input.tsx` L12 | `h-9` (36px) | 推奨未満 |
| Drawer 閉じる | `shared/components/ui/Drawer.tsx` L66 | `size-8` (32px) | 押しづらい |
| TaskListRow 操作 | `goals/detail/components/ui/TaskListRow.tsx` L85,95 | `size-7` (28px) | 操作困難 |
| KanbanCard チェック | `dashboard/components/client/ui/KanbanCard.tsx` L103 | `size-4` (16px) | タッチ不可 |

**解決策:**
- Button: モバイル時 `min-h-[44px]` を追加（デスクトップは現行維持可）
- Input: `h-9` → `h-11`（44px）に変更
- アイコンボタン: `min-h-[44px] min-w-[44px]` のタッチエリアを確保（視覚的サイズは変えずパディングで対応）
- KanbanCard チェックボックス: クリック領域を拡張（`p-2` 追加でタッチエリア確保）

---

### B-2. `min-h-screen` を `min-h-dvh` に統一

**現状:**
iOS Safari でアドレスバーの表示/非表示により `100vh` が実際のビューポートと一致しない問題。
AppLayout は `h-dvh` 対応済みだが、以下のページで `min-h-screen` が残存。

| ファイル | 行 |
|---------|-----|
| `auth/components/client/LoginFormPresenter.tsx` | L31 |
| `auth/components/client/SignupFormPresenter.tsx` | L31 |
| `app/error.tsx` | L8 |
| `app/not-found.tsx` | L9 |
| `shared/components/layouts/Sidebar.tsx` | L50 |

**解決策:**
- 上記5ファイルの `min-h-screen` / `h-screen` を `min-h-dvh` / `h-dvh` に一括置換

---

### B-3. モバイルでのフォーム入力の最適化

**現状:**
認証フォーム（`h-12` = 48px）とそれ以外のフォーム（`h-9` = 36px）でサイズが異なる。

**影響:** 認証以外のフォーム（タスク作成、ゴール作成等）がモバイルで操作しづらい。

**解決策:**
- 共通 Input コンポーネントのデフォルト高さを `h-11`（44px）に変更
- 認証フォームの `h-12` はそのまま維持

---

### B-4. TaskDetailPopover / GoalDetailDrawer のボタンサイズ

**現状:**
`min-h-[36px]` のボタンが複数箇所にある。

| ファイル | 現在 |
|---------|------|
| `TaskDetailPopover/index.tsx` L103 | `min-h-[36px]` |
| `GoalDetailDrawer.tsx` 複数箇所 | `min-h-[36px]` |
| `TaskDetailDrawer.tsx` 複数箇所 | `min-h-[36px]` |

**解決策:**
- 全て `min-h-[44px]` に統一

---

### B-5. 週次レビュー詳細のモバイル表示

**現状:**
`TaskRankingSection` や `WeeklyStatsSection` のテーブル形式コンテンツにモバイル対応が不足。

**解決策:**
- テーブルレイアウトをモバイルでカード形式に切り替え
- `overflow-x-auto` でテーブルの横スクロールを可能に（最低限の対応）

---

### B-6. SummaryCards のモバイル表示改善

**現状:**
`grid-cols-2 sm:grid-cols-4` で2列表示になるが、カード内テキストが窮屈。

**解決策:**
- モバイル時のフォントサイズを `text-sm` に縮小
- カード内パディングを `p-3` → `p-2 sm:p-3` に調整

---

### B-7. 全体的なフォントサイズの見直し（文字が小さすぎる）

**現状:**
サービス全体で `text-[10px]`（10px）や `text-[11px]`（11px）が多用されており、可読性が低い。
特にモバイルでは視認性に問題がある。

**小さすぎるフォントサイズの使用箇所:**

| サイズ | 用途 | 主なファイル |
|--------|------|-------------|
| `text-[10px]` | グループラベル、優先度バッジ、パーセンテージ | Sidebar L68, TaskListRow L61, TodayPomodoroProgress L54, TaskRankingSection L19 |
| `text-[11px]` | サブラベル、補足情報、カード内テキスト | PageHeader L21, KanbanCard L77/L86/L139, KanbanColumn L74, ReviewCard L42, ActivityCalendar L101, SettingsTabNav L63, InsightsDashboardPresenter L61, TaskRankingSection L118 |
| `text-xs` (12px) | ボタン、説明文、ラベル、日付 | Button(sm) L21, DetailContent L71, GoalsListPresenter L160/L262, MonthSection L13, ProfilePresenter L89 |

**影響:**
- 特にモバイルや低解像度ディスプレイで文字が読みづらい
- アクセシビリティの観点で WCAG 推奨の最小フォントサイズ（16px）を大きく下回る箇所が多い
- 年配のユーザーや視力の弱いユーザーにとって使いづらい

**解決策:**
- 最小フォントサイズを `text-xs`（12px）に引き上げ、`text-[10px]` / `text-[11px]` を廃止
- 本文テキストのベースサイズを `text-sm`（14px）→ `text-base`（16px）に引き上げ
- 補足情報・メタデータは `text-sm`（14px）を最小とする
- 段階的な変更が必要なため、以下の優先度で対応:

| 現在 | 変更後 | 対象 |
|------|--------|------|
| `text-[10px]` | `text-xs` (12px) | バッジ、ラベル |
| `text-[11px]` | `text-sm` (14px) | サブラベル、補足情報 |
| `text-xs` (本文系) | `text-sm` (14px) | 説明文、日付、ラベル |
| `text-sm` (本文系) | `text-base` (16px) | メインの本文テキスト |
| `text-[13px]` | `text-sm` (14px) | カンバンカードテキスト |
| `text-[15px]` | `text-base` (16px) | レビューカード見出し |

---

## C. セキュリティの改善

### C-1. レートリミットの導入

**現状:**
全 API エンドポイントにレートリミットがない。

**リスク:**
- ログイン・サインアップへのブルートフォース攻撃
- API エンドポイントへの DDoS 攻撃

**解決策:**
- 認証エンドポイント: 5回/分（IP ベース）
- 一般 API: 60回/分（ユーザーベース）
- Vercel Edge Functions の Rate Limiting または `upstash/ratelimit` を導入

---

### C-2. セキュリティヘッダーの追加

**現状:**
`next.config.ts` が空で、セキュリティヘッダーが未設定。

**リスク:**
- Clickjacking 攻撃（`X-Frame-Options` 未設定）
- MIME-type sniffing（`X-Content-Type-Options` 未設定）

**解決策:**
`next.config.ts` に以下を追加:

```typescript
async headers() {
  return [{
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ],
  }];
}
```

---

### C-3. CSRF 保護の強化

**現状:**
POST/PATCH/DELETE エンドポイントに明示的な CSRF 保護がない。
Supabase の Cookie ベースセッションを使用しているため、CSRF 攻撃のリスクがある。

**解決策:**
- Supabase Cookie に `SameSite=Lax` が設定されていることを確認（Supabase SSR のデフォルト動作を検証）
- 必要に応じて CSRF トークン検証を POST/PATCH/DELETE ルートに追加

---

### C-4. Supabase RLS（Row Level Security）の導入

**現状:**
全てのアクセス制御がアプリケーション層（API Route 内の `userId` フィルタリング）で実装されている。
データベース層での保護がない。

**リスク:**
- アプリケーション層のバグで他ユーザーのデータにアクセスできる可能性（Defense in Depth の欠如）

**解決策:**
- 主要テーブル（goals, tasks, time_entries, weekly_reviews）に RLS ポリシーを追加
- `auth.uid() = user_id` ベースの SELECT/INSERT/UPDATE/DELETE ポリシーを設定
- Prisma は Service Role Key で接続するため、RLS バイパスの設定に注意

---

### C-5. Goal 削除時の userId フィルタリング追加

**現状:**
`src/app/api/goals/[id]/route.ts` L87 で `where: { id }` のみでゴールを削除している。
直前に userId チェックは行っているが、削除クエリ自体に userId が含まれていない。

**解決策:**
```typescript
// 現在
await prisma.goal.delete({ where: { id } });

// 改善
await prisma.goal.delete({ where: { id, userId: user.id } });
```

---

## D. コード品質・可読性の改善

### D-1. `useState` の型パラメータ未指定を修正

**現状:**
CLAUDE.md で `useState` には常に型パラメータを明示すると規定しているが、30箇所以上で違反している。

**主な違反ファイル（抜粋）:**

| ファイル | 行 | 現在 |
|---------|-----|------|
| `reviews/list/hooks/query/useGetWeeklyReviews.ts` | L13-14 | `useState(true)`, `useState(0)` |
| `dashboard/hooks/query/useGetDashboardTasks.ts` | L29-30 | 型未指定 |
| `pomodoroTimer/context/PomodoroProvider.tsx` | L34-39 | 複数箇所 |
| `shared/providers/AuthProvider.tsx` | L20 | 型未指定 |
| `shared/components/layouts/Sidebar.tsx` | L31 | 型未指定 |
| `shared/components/ui/Select.tsx` | L23 | 型未指定 |

**解決策:**
- 全ファイルの `useState` に型パラメータを追加
- ESLint ルールで `useState` の型パラメータを必須化（カスタムルール or `@typescript-eslint` 活用）

---

### D-2. Presenter コンポーネントの Container/Presenter パターン違反

**現状:**
Presenter 内で `useState` / `useEffect` を使用し、ビジネスロジックを含むコンポーネントがある。

**主な違反箇所:**

| ファイル | 状態数 | 問題 |
|---------|--------|------|
| `GoalDetailPresenter.tsx` | 9個の useState | 削除処理・モーダル管理・フィルタロジックを含む |
| `AccountPresenter.tsx` | 2個の useState | `showModal`, `isDeleting` の管理 |
| `SecurityPresenter.tsx` | 1個の useState | `show` 状態管理 |
| `PomodoroTimer.tsx` | 1個の useState | `isExpanded` 管理 |

**影響:**
- Presenter のテスタビリティが低下
- Container と Presenter の責務境界が曖昧

**解決策:**
- `GoalDetailPresenter.tsx` を優先的にリファクタリング
  - UI状態（モーダル開閉、フィルター）は Container に移動
  - 削除処理等のビジネスロジックは Container のハンドラーに移動
  - Presenter は props → JSX のみに

---

### D-3. 巨大コンポーネントの分割

**現状:**

| ファイル | 行数 | 問題 |
|---------|------|------|
| `GoalDetailPresenter.tsx` | 350+ 行 | 複数モーダル管理 + フィルタ + 削除ロジック |
| `DashboardContainer.tsx` | 289 行 | タスク移動 + 楽観的更新 + フォーム処理 |
| `PomodoroTimer.tsx` | 278 行 | 内部にサブコンポーネント定義 |

**解決策:**
- `GoalDetailPresenter.tsx`: GoalDetailContainer を作成し、状態管理を分離。Presenterはpropsのみに
- `DashboardContainer.tsx`: タスク移動ロジックを `useDashboardTaskMove` カスタムフックに抽出
- `PomodoroTimer.tsx`: 内部サブコンポーネント（CircularProgress, CompactTimer, ExpandedPanel）を別ファイルに分離

---

### D-4. API Route の認証パターン共通化

**現状:**
全 API Route で以下の同じ認証コードが繰り返されている。

```typescript
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) return errorResponse("unauthorized", "認証が必要です");
```

**影響:** 約20ファイルで同一コードの重複。修正漏れのリスク。

**解決策:**
- `src/lib/api-auth.ts` に認証ヘルパー関数を作成

```typescript
export async function requireAuth(): Promise<{ user: User; supabase: SupabaseClient }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new UnauthorizedError();
  return { user, supabase };
}
```

---

### D-5. `Record<string, unknown>` を具体的な型に変更

**現状:**
フォームデータの受け取りで `Record<string, unknown>` が多用されている。

| ファイル | 行 |
|---------|-----|
| `DashboardContainer.tsx` | L232 |
| `useUpdateTask.ts` | L9, L19 |
| `useUpdateGoal.ts` | L10 |
| `GoalDetailPresenter.tsx` | L135, L208, L219 |
| `GoalsListPresenter.tsx` | L43 |

**影響:** 型安全性が失われ、ランタイムエラーのリスクが高い。

**解決策:**
- 各 mutation hook の引数型を DTO の入力型（Zod infer 型）に変更
- 例: `Record<string, unknown>` → `UpdateTaskInput` (Zod スキーマから推論)

---

### D-6. 関数の戻り値型の明示

**現状:**
コーディング規約で戻り値型の明示が必須とされているが、多数のハンドラ関数で未指定。

**主な違反箇所（抜粋）:**
- `GoalsListContainer.tsx` L46, L51: `handleCreate`, `handleEdit`
- `DashboardContainer.tsx` L182, L248, L254: 各ハンドラ
- `PomodoroCompletionModal.tsx` L35, L44, L49: 各ハンドラ
- `PomodoroTimer.tsx` L139: ハンドラ

**解決策:**
- 全ハンドラ関数に戻り値型（`void` or `Promise<void>`）を明示
- ESLint の `@typescript-eslint/explicit-function-return-type` を有効化検討

---

### D-7. 日付計算の UTC/ローカルタイム混在

**現状:**
API Route では UTC ベース（`getMondayUTC`, `toDateStringUTC`）を使用しているが、フロントエンドではローカルタイム（`toDateString`）を使用。

| レイヤー | 方式 | ファイル例 |
|---------|------|-----------|
| API Route | UTC | `insights/route.ts`, `weekly-reviews/route.ts` |
| フロントエンド | ローカル | `DashboardContainer.tsx` L38 |

**影響:** タイムゾーン境界（UTC 0時前後）でデータの不整合が発生する可能性。

**解決策:**
- フロントエンドからの日付送信時にタイムゾーン情報を含める
- または、全ての日付計算を UTC に統一し、表示時のみローカルタイムに変換

---

### D-8. Query hooks の重複パターン統合

**現状:**
全ての query hooks が `useState + useEffect + version` パターンで同一構造。

```typescript
// この同じパターンが10ファイル以上で繰り返されている
const [data, setData] = useState<T | null>(null);
const [isLoading, setIsLoading] = useState(true);
const [version, setVersion] = useState(0);

useEffect(() => {
  let cancelled = false;
  async function load() {
    setIsLoading(true);
    const result = await fetchData();
    if (!cancelled) { setData(result); setIsLoading(false); }
  }
  load();
  return () => { cancelled = true; };
}, [version]);

const refetch = useCallback(() => setVersion(v => v + 1), []);
```

**解決策:**
- 汎用 `useQuery` フックを `src/shared/hooks/useQuery.ts` に作成
- 各 query hooks はフェッチ関数のみを定義し、`useQuery` に委譲

---

## E. 振り返り機能の改善

### E-1. 振り返りメモ（reflection）の入力機能を実装

**現状:**
DB に `mood`（気分）と `reflection`（振り返りメモ、最大2000文字）カラムが定義済みだが、更新 API と入力 UI が未実装。

**影響:**
- Pomovue のコアコンセプト「記録する → 振り返る → 気づく → 計画する」の「振り返る」パートが不完全
- ユーザーが気づきを言語化する手段がない

**解決策:**
1. **PATCH `/api/weekly-reviews/[id]`** エンドポイントを追加（mood + reflection の更新）
2. 詳細ページに以下を追加:
   - **気分セレクター**: 5段階の絵文字ボタン（great/good/normal/tired/tough）
   - **振り返りメモ**: テキストエリア（プレースホルダー: `"今週はどんな1週間でしたか？気づいたことを書いてみましょう"`）
   - **保存ボタン**: 自動保存 or 明示保存

---

### E-2. 振り返りの定義とタイミングを明確化

**現状:**
- 週次レビューは `/review` ページにアクセスすると自動生成される
- 「いつ振り返るか」のガイダンスがない
- 通知・リマインダーがない

**影響:**
- ユーザーが振り返りのタイミングを逃す
- 習慣化されない

**解決策:**
1. **振り返りの定義を UI に組み込む**
   - レビュー詳細ページの冒頭に「この振り返りでやること」ガイドを追加
   ```
   1. 数字を見る — 今週のポモドーロ数と時間を確認
   2. パターンを見つける — 集中できた曜日・時間帯を確認
   3. 気づきを書く — 良かったこと・改善したいことをメモ
   4. 来週を計画する — タスクを整理してダッシュボードへ
   ```
2. **サイドバーに未レビューバッジを表示**
   - 月曜以降、今週の振り返りが未入力（`reflection` が null）の場合にバッジ表示
3. **ダッシュボードに振り返りリマインダーカードを表示**
   - 月曜に「先週の振り返りをしませんか？」カードを表示

---

### E-3. 来週のタスク計画ウィザードの実装

**現状:**
レビュー詳細ページに「来週を計画する」セクションがあるが、ダッシュボードへのリンクのみ。
専用の計画UIがない。

**影響:**
- 振り返り → 計画の接続が弱い
- ユーザーが「振り返ったけど、次に何をすればいいか分からない」状態になる

**解決策:**
レビュー詳細ページ内に計画セクションを追加:

1. **今週の振り返りサマリー**（自動生成）
   - `"今週は{pomodoroCount}ポモドーロ完了。{bestDay}が最も集中できました"`
2. **来週のフォーカス設定**
   - 週のテーマ（テキスト入力、任意）: `"来週、特に力を入れたいことは？"`
   - 週間目標ポモドーロ数の見直し（現在の設定値を表示 + 変更リンク）
3. **未完了タスクの繰り越し確認**
   - 今週の未完了タスクを一覧表示
   - チェックボックスで来週に繰り越すタスクを選択
4. **ダッシュボードで計画する** ボタン

---

### E-4. インサイトから振り返りへの連携強化

**現状:**
インサイトページと週次レビューページが独立しており、相互の連携がない。

**影響:**
- インサイトで気づいたパターンを振り返りに活かせない
- 「気づく → 計画する」のループが閉じない

**解決策:**
1. **レビュー詳細ページにインサイトカードを埋め込み**
   - 該当週のデータから自動生成（例: `"今週の集中ピークは火曜午前でした"`）
   - インサイトページへのリンク付き
2. **インサイトページにレビューへのリンク追加**
   - `"この傾向を踏まえて、今週の振り返りをしませんか？"` CTA

---

### E-5. ポモドーロ完了後のミニ振り返り強化

**現状:**
ポモドーロ完了時は集中度（高/普通/低）の3択のみ。

**影響:**
- セッション中の気づきが記録されない
- 集中度の理由が分からない

**解決策:**
完了モーダルにオプションのメモ欄を追加:
- 集中度選択の下に1行テキスト入力（任意）
- プレースホルダー: `"このセッションで気づいたこと（任意）"`
- TimeEntry に `note` カラムを追加（短いメモ用、100文字制限）
- 週次レビューのタスクランキングにメモを集約表示

---

## Issue 化の推奨順序

### Phase 1: リリースブロッカー（優先度: 最高）

| # | カテゴリ | タイトル | 関連項目 |
|---|---------|---------|---------|
| 1 | セキュリティ | レートリミットの導入 | C-1 |
| 2 | セキュリティ | セキュリティヘッダーの追加 | C-2 |
| 3 | セキュリティ | Goal 削除の userId フィルタリング追加 | C-5 |
| 4 | モバイル | `min-h-screen` → `min-h-dvh` 一括修正 | B-2 |

### Phase 2: コア体験の向上（優先度: 高）

| # | カテゴリ | タイトル | 関連項目 |
|---|---------|---------|---------|
| 5 | 振り返り | 振り返りメモ（reflection）の入力機能 | E-1 |
| 6 | 振り返り | 振り返りのガイダンスとリマインダー | E-2 |
| 7 | 振り返り | 来週の計画セクション | E-3 |
| 8 | UI/UX | エラーメッセージの種別分岐 | A-2 |
| 9 | モバイル | タッチターゲットサイズの統一 | B-1 |
| 10 | モバイル | Input コンポーネントの高さ統一 | B-3 |
| 11 | モバイル | 全体的なフォントサイズの見直し | B-7 |

### Phase 3: コード品質・保守性（優先度: 中）

| # | カテゴリ | タイトル | 関連項目 |
|---|---------|---------|---------|
| 11 | コード | useState 型パラメータの一括修正 | D-1 |
| 12 | コード | GoalDetailPresenter の Container/Presenter 分離 | D-2 |
| 13 | コード | API Route 認証パターンの共通化 | D-4 |
| 14 | コード | Record<string, unknown> を DTO 型に変更 | D-5 |
| 15 | コード | 関数の戻り値型の明示 | D-6 |
| 16 | コード | 日付計算の UTC 統一 | D-7 |

### Phase 4: 磨き上げ（優先度: 低）

| # | カテゴリ | タイトル | 関連項目 |
|---|---------|---------|---------|
| 17 | UI/UX | 英語/日本語の混在修正 | A-1 |
| 18 | UI/UX | トースト通知の表現統一 | A-4 |
| 19 | UI/UX | 空状態メッセージの改善 | A-3 |
| 20 | UI/UX | プレースホルダーの統一 | A-6 |
| 21 | UI/UX | ランディングページの訴求文改善 | A-5 |
| 22 | 振り返り | インサイト ↔ レビューの連携 | E-4 |
| 23 | 振り返り | ポモドーロ完了後のミニ振り返り | E-5 |
| 24 | モバイル | Drawer/Popover ボタンサイズ統一 | B-4 |
| 25 | モバイル | レビュー詳細のモバイル表示 | B-5 |
| 26 | コード | 巨大コンポーネントの分割 | D-3 |
| 27 | コード | Query hooks の汎用化 | D-8 |
| 28 | セキュリティ | CSRF 保護の強化 | C-3 |
| 29 | セキュリティ | Supabase RLS の導入 | C-4 |
