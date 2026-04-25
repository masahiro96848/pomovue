# UI 改善計画 — 視認性・可読性・初回ユーザー体験

**作成日**: 2026-04-25
**ステータス**: 提案（レビュー待ち）

---

## 目的

Pomovue の UI を「見やすく、初めてのユーザーでも安心して使える」レベルに引き上げる。
本ドキュメントでは **現状の課題** → **改善案** → **優先度** を整理し、実装の指針とする。

---

## 1. カラー・コントラストの改善

### 1-1. muted-foreground の視認性向上

**現状の課題**: `--muted-foreground: oklch(0.5 0.018 80)` は背景 `oklch(0.985)` に対して WCAG AA のコントラスト比をギリギリ満たす程度。ラベルや補足テキストが薄く感じる場面がある。

**改善案**:

| トークン | 現在値 | 提案値 | 理由 |
|---------|--------|--------|------|
| `--muted-foreground` | `oklch(0.5 0.018 80)` | `oklch(0.45 0.02 80)` | 補足テキストの可読性向上（コントラスト比 4.5:1 以上を確保） |
| `--border` | `oklch(0.91 0.014 80)` | `oklch(0.88 0.016 80)` | カード境界をより明確に |

### 1-2. セマンティックカラーの新設

**現状の課題**: ステータス表示が `text-primary`（進行中）と `text-muted-foreground`（完了）のみで、視覚的な差が弱い。また `text-red-500` 等のハードコードカラーがデザインシステムの原則に反している。

**改善案**: セマンティックカラートークンを新設する。

```css
:root {
  --success: oklch(0.55 0.15 145);       /* 完了・成功 — 緑系 */
  --success-foreground: oklch(0.99 0 0);
  --warning: oklch(0.65 0.16 70);        /* 注意・期限間近 — アンバー系 */
  --warning-foreground: oklch(0.25 0 0);
  --info: oklch(0.6 0.12 240);           /* 情報 — ブルー系 */
  --info-foreground: oklch(0.99 0 0);
}
```

**用途マッピング**:

| 用途 | 現在 | 提案 |
|------|------|------|
| タスク完了 | `text-muted-foreground` | `text-success` |
| 期日超過 | `text-red-500`（ハードコード） | `text-destructive` |
| 期限間近 | `text-primary` | `text-warning` |
| ポモドーロ進捗 80%+ | なし | `text-success` |

---

## 2. タイポグラフィ・テキスト階層の改善

### 2-1. ページヘッダーの統一

**現状の課題**: ヘッダーのスペーシングが画面ごとにバラバラ。

| 画面 | ヘッダー余白 |
|------|-------------|
| GoalsPage | `mb-6 sm:mb-8` |
| InsightsPage | `mb-8` |
| SettingsPage | `mb-6` |
| WeeklyReviewDetailPage | `mb-6 sm:mb-8` |
| DashboardContent | `border-b px-6 py-4`（独自スタイル） |

**改善案**: ページヘッダーを共通コンポーネント化し、余白を統一する。

```tsx
// components/shared/PageHeader.tsx
type PageHeaderProps = {
  englishLabel: string;    // "Goals", "Insights" 等
  title: string;           // "ゴール", "あなたの記録" 等
  description?: string;    // 補足テキスト（任意）
  action?: React.ReactNode; // 右側のアクションボタン（任意）
};
```

**統一ルール**:
- 余白: `mb-8`（全ページ共通）
- 英語ラベル: `text-[11px] font-semibold tracking-[0.18em] uppercase text-muted-foreground mb-2`
- タイトル: `text-2xl sm:text-[28px] font-bold tracking-tight text-foreground leading-tight`
- 説明文: `text-sm text-muted-foreground mt-1.5 max-w-prose leading-relaxed`

### 2-2. セクション間スペーシングの統一

**改善案**: ページ内のセクション間隔を統一する。

| レベル | 値 | 用途 |
|--------|-----|------|
| ページヘッダー下 | `mb-8` | ヘッダー → コンテンツ |
| セクション間 | `gap-6` | セクションカード同士 |
| カード内セクション | `gap-4` | カード内の要素間 |
| インライン要素 | `gap-2` / `gap-3` | ラベルとアイコン等 |

### 2-3. 数値表示の改善

**現状の課題**: 数値に `tabular-nums` が付いていない箇所がある。

**改善案**: 数値を表示するすべての箇所に `tabular-nums` を付与するルールを明文化。StatCard コンポーネントでは自動付与する。

---

## 3. コンポーネントの一貫性改善

### 3-1. Button コンポーネントの統一利用

**現状の課題**: `components/ui/Button.tsx` に CVA ベースの Button コンポーネントがあるにもかかわらず、多くの画面で独自の `<button className="bg-primary ...">` が使われている。

**問題箇所（主要なもの）**:
- `GoalsPage.tsx:206-213` — 新規ゴールボタン
- `GoalsPage.tsx:294-299` — 空状態の「ゴールを作成する」ボタン
- `DailyCalendarGrid.tsx:229-252` — タスク追加ボタン
- `PomodoroTimer.tsx:214-247` — 各種コントロールボタン
- `Sidebar.tsx:149-155` — 折りたたみトグル

**改善案**: すべてのボタンを `<Button>` コンポーネント経由に統一する。不足しているバリアントを追加:

```tsx
const buttonVariants = cva(/* ... */, {
  variants: {
    variant: {
      // 既存
      default: "...",
      outline: "...",
      secondary: "...",
      ghost: "...",
      destructive: "...",
      link: "...",
      // 新規追加
      "ghost-destructive": "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
    },
    size: {
      // 既存
      default: "h-9 gap-1.5 px-3",
      sm: "h-8 gap-1 px-2.5 text-xs",
      lg: "h-10 gap-1.5 px-4",
      icon: "size-9",
      // 新規追加
      "icon-sm": "size-8",
    },
  },
});
```

### 3-2. アイコンの統一

**現状の課題**: Phosphor Icons（`react-icons/pi`）とインライン SVG が混在している。

**問題箇所**:
- `GoalsPage.tsx:377-409` — 編集・削除アイコンがインライン SVG
- `DailyCalendarGrid.tsx:181-206` — 星・チェックアイコンがインライン SVG
- `PomodoroTimer.tsx:225-237` 等 — 再生・停止アイコンがインライン SVG

**改善案**: すべてのアイコンを Phosphor Icons に統一する。

| 用途 | インライン SVG → | Phosphor Icons |
|------|-----------------|----------------|
| 編集 | カスタム SVG | `PiPencilSimpleBold` |
| 削除 | カスタム SVG | `PiTrashBold` |
| 再生 | カスタム SVG | `PiPlayBold` |
| 一時停止 | カスタム SVG | `PiPauseBold` |
| 停止 | カスタム SVG | `PiStopBold` |
| スキップ | カスタム SVG | `PiSkipForwardBold` |
| 追加 | カスタム SVG | `PiPlusBold` |
| 星 | カスタム SVG | `PiStarFill` |
| チェック | カスタム SVG | `PiCheckBold` |

### 3-3. cn() ユーティリティの統一利用

**現状の課題**: テンプレートリテラル結合（`` `class1 ${condition ? "a" : "b"}` ``）と `cn()` が混在。

**問題箇所**:
- `KanbanCard.tsx:60-66` — 4層のテンプレートリテラル結合
- `DailyCalendarGrid.tsx:75-81` — TaskCard のスタイル
- `DailyCalendarGrid.tsx:90-93` — チェックボタンのスタイル
- `DailyCalendarGrid.tsx:170-177` — ColumnHeader のスタイル

**改善案**: 条件付きクラスは必ず `cn()` を使う。テンプレートリテラル結合は禁止。

```tsx
// NG
className={`rounded-xl ${isDone ? "bg-gradient-to-r" : "bg-card"}`}

// OK
className={cn(
  "rounded-xl",
  isDone ? "from-primary/10 to-primary/5 bg-gradient-to-r" : "bg-card",
)}
```

---

## 4. ローディング・空状態の改善

### 4-1. ローディング表示の統一

**現状の課題**: 画面によってローディング表示がバラバラ。

| 画面 | 現状 |
|------|------|
| DashboardContent | `<DashboardSkeleton />`（スケルトン） |
| GoalsPage | `"読み込み中..."` テキストのみ |
| InsightsPage | `"読み込み中..."` テキストのみ |
| WeeklyReviewDetailPage | `"読み込み中..."` テキストのみ |

**改善案**: 共通のローディングコンポーネントを用意し、2パターンに統一する。

```tsx
// パターン1: ページレベルスケルトン（データ構造が既知の場合）
// → Dashboard のように各カードのスケルトンを表示

// パターン2: 汎用ローディング（データ構造が不明 or シンプルなページ）
// components/shared/PageLoading.tsx
function PageLoading() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
      <p className="text-muted-foreground text-sm font-medium">読み込み中...</p>
    </div>
  );
}
```

### 4-2. 空状態の改善

**現状の課題**: 空状態のメッセージが「データがありません」等の淡白なテキスト。初回ユーザーにとって次のアクションが不明瞭。

**改善案**: 空状態に以下の3要素を必ず含める。

1. **アイコン**: 何のデータがないかを視覚的に示す
2. **メインメッセージ**: 状況を伝える（例: 「まだゴールがありません」）
3. **サブメッセージ + CTA**: 次のアクションを具体的に提示

```tsx
// components/shared/EmptyState.tsx
type EmptyStateProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
};
```

**各画面の改善例**:

| 画面 | 現在のメッセージ | 改善後 |
|------|-----------------|--------|
| ゴール | 「ゴールがありません」 | 「最初のゴールを設定して、作業を整理しましょう」+ CTA ボタン |
| インサイト | 「データがありません」 | 「ポモドーロを3回以上記録すると、あなたの集中パターンが見えてきます」 |
| ダッシュボード空 | 「タスクをドラッグ」 | 「右上の + ボタンからタスクを追加、または他の日からドラッグ」 |
| レビュー | 表示なし | 「最初の1週間の記録が溜まるとレビューが生成されます」 |

---

## 5. 情報密度の最適化

### 5-1. KanbanCard / TaskCard の整理

**現状の課題**: カード内にゴールラベル・優先度バッジ・ポモドーロ数・開始ボタンが詰まりすぎて、小さなカラムでは読みにくい。

**改善案**:

```
改善前（現状）:
+---------------------------+
| [Goal Label]              |
| Task title                |
| Description...            |
| [高] [space] [🍅2/5] [▶]  |
+---------------------------+

改善後:
+---------------------------+
| ● Task title        [▶]  |   ← ゴール色は左ボーダーで表現（既存）
| [高] [🍅 2/5]             |   ← 2行目: 優先度 + ポモドーロのみ
+---------------------------+
```

**具体的な変更**:
- ゴール名ラベル（色付きバッジ）→ 左ボーダーのみで表現（既にやっている）。カード内のゴール名テキストは tooltip に移動
- 優先度とポモドーロ数を同じ行にまとめる
- ポモドーロ開始ボタンをホバー時のみ表示（モバイルでは常時表示）
- Description はデフォルト非表示（ダッシュボードのカードはコンパクトさ重視）

### 5-2. ダッシュボードカラムヘッダーの視認性

**現状の課題**: 「Today」「Done」のグラデーションヘッダーは目を引くが、日付カラムとのコントラスト差が大きく、情報の重要度が不均一に見える。

**改善案**:
- Today: `bg-primary text-white` のシンプルな背景に変更（グラデーション廃止）
- Done: `bg-primary/15 text-primary` に変更（控えめに）
- 日付カラム: `border-b` + 太字日付（現状維持）

---

## 6. モーダル・フォームの改善

### 6-1. モーダルの余白改善

**現状の課題**: モーダル内の `px-6 py-5` が狭く、フォーム要素が窮屈に見える。

**改善案**:

| 部位 | 現在 | 提案 |
|------|------|------|
| タイトル部 | `px-6 py-4` | `px-6 py-5` |
| コンテンツ部 | `px-6 py-5` | `px-6 py-6` |
| フッター部 | `px-6 py-4` | `px-6 py-4`（据え置き） |
| ラベル → 入力間 | なし（密着） | `space-y-1.5`（Label → Input 間） |
| フォームフィールド間 | 個別指定 | `space-y-5`（統一） |

### 6-2. Input の改善

**現状の課題**: Input の `bg-muted/40` が控えめすぎて、入力欄の位置がわかりにくい。

**改善案**:
- フォーカス前: `bg-background border-input`（白背景 + 明確なボーダー）
- フォーカス時: `border-primary ring-2 ring-primary/20`（リングを強調）
- プレースホルダー: 具体的な例文を提示（例: 「英語学習を続ける」）

---

## 7. レスポンシブ改善

### 7-1. モバイルでのダッシュボード表示

**現状の課題**: ダッシュボードのカンバンはモバイルでは横スクロールが必要で見づらい。

**改善案**:
- モバイル（`< md`）ではカンバン → リスト表示に切り替えるトグルを用意
- Today のタスクをリスト表示で優先的に見せる
- 日付カラムはアコーディオンで折りたたみ

### 7-2. フィルターのモバイル対応

**現状の良い点**: GoalsPage で `<select>` への切り替えが実装済み。他のページ（Insights の期間フィルタ等）にも同じパターンを適用する。

---

## 8. マイクロインタラクションの追加

### 8-1. カード操作のフィードバック

| 操作 | 現在 | 提案 |
|------|------|------|
| タスク完了 | チェックアニメーション（motion.svg） | + 完了行に控えめなフェード遷移を追加 |
| カードドラッグ | `-translate-y-0.5` のみ | + ドロップ先カラムのハイライト強化（`bg-primary/10 ring-2 ring-primary/20`） |
| ボタンクリック | `transition-colors` | + `active:scale-95` で押下感を追加 |

### 8-2. ページ遷移

**改善案**: `framer-motion` の `AnimatePresence` でページコンテンツのフェードイン（`opacity: 0 → 1, y: 8 → 0, duration: 200ms`）を追加。

---

## 9. 実装優先度

### Phase A: 即効性が高い（デザインシステム + 共通コンポーネント）

| # | 項目 | 影響範囲 | 工数 |
|---|------|---------|------|
| A1 | カラートークン調整（muted-foreground, border） | 全画面 | 小 |
| A2 | セマンティックカラー追加（success, warning, info） | globals.css + design-system.md | 小 |
| A3 | PageHeader 共通コンポーネント化 | 全ページ | 中 |
| A4 | Button バリアント追加 + 全画面統一 | 全画面 | 中 |
| A5 | PageLoading / EmptyState 共通化 | 全画面 | 中 |

### Phase B: 各画面の改善

| # | 項目 | 影響範囲 | 工数 |
|---|------|---------|------|
| B1 | アイコン統一（インライン SVG → Phosphor） | GoalsPage, DailyCalendarGrid, PomodoroTimer | 中 |
| B2 | cn() 統一（テンプレートリテラル排除） | KanbanCard, DailyCalendarGrid | 中 |
| B3 | KanbanCard / TaskCard 情報密度最適化 | Dashboard | 中 |
| B4 | カラムヘッダーの視認性改善 | Dashboard | 小 |
| B5 | モーダル余白改善 | Modal, GoalFormModal, TaskFormModal | 小 |
| B6 | Input 改善 | 全フォーム | 小 |

### Phase C: UX 向上

| # | 項目 | 影響範囲 | 工数 |
|---|------|---------|------|
| C1 | マイクロインタラクション追加 | 全画面 | 中 |
| C2 | モバイルリスト表示対応 | Dashboard | 大 |
| C3 | 初回ユーザー向けオンボーディングヒント | Dashboard, Goals | 中 |

---

## 10. デザインシステム更新項目

本改善計画に基づき、`docs/development/design-system.md` に以下を追加・更新する:

1. **セマンティックカラー**: success / warning / info トークンを section 2 に追加
2. **共通コンポーネント**: PageHeader / PageLoading / EmptyState を section 5 に追加
3. **Button バリアント**: ghost-destructive / icon-sm を section 5-7 に追加
4. **スペーシングルール**: セクション間の余白統一ルールを section 4 に追加
5. **アイコン利用ルール**: インライン SVG 禁止ルールを section 8 に追加
6. **cn() 利用ルール**: テンプレートリテラル結合禁止を新規 section に追加
