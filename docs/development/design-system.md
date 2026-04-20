# デザインシステム

**更新日**: 2026-04-05

> このドキュメントは Momentio のデザインシステムの唯一の情報源（Single Source of Truth）です。
> 新しいページ・コンポーネントを実装するときは必ずここを参照し、一貫性を保ってください。

---

## 1. デザイン原則

| 原則 | 内容 |
|------|------|
| **Glassmorphism モダン** | 半透明カード + backdrop-blur + 多層シャドウで奥行きと洗練さを表現する |
| **Teal × Orange** | Primary: Teal（信頼・集中）、Accent: Orange（行動・活力）の 2 色体系 |
| **トークン駆動** | カラー・シャドウ・アニメーションを CSS 変数で一元管理し、変更を 1 箇所で完結させる |
| **モバイルファースト** | デフォルトをモバイル幅で設計し、`sm:` `md:` `lg:` で段階的に拡張する |
| **コンポーネント駆動** | shadcn/ui をベースにし、パターンを共通化して再利用する |
| **日本語 UI 優先** | Noto Sans JP + Inter で日本語の可読性を確保する |
| **アクセシブル** | `prefers-reduced-motion` 対応、最小タップ領域 44px、フォーカスリング必須 |

---

## 2. カラーシステム

### ブランドカラー

| ロール | Tailwind | HEX | 用途 |
|--------|----------|-----|------|
| **Brand（Primary）** | `teal-600` | `#0D9488` | 主要アクション・アクティブ状態・進捗バー |
| **Accent（CTA）** | `orange-500` | `#F97316` | CTA ボタン・強調要素・通知バッジ |

### ブランドカラーの用途一覧

| 用途 | クラス |
|------|--------|
| Primary ボタン | `bg-teal-600 text-white hover:bg-teal-700` |
| CTA ボタン（Accent） | `bg-orange-500 text-white hover:bg-orange-600` |
| ページヘッダーアイコン背景 | `bg-teal-600` |
| アクティブなナビアイテム | `border-teal-500 bg-teal-50/80 text-teal-700` |
| リンク・強調テキスト | `text-teal-600` / `text-orange-500` |
| トグル ON 状態 | `bg-teal-500` |
| 進捗バー完了色 | `bg-teal-500` |
| フォーカスリング | `focus:ring-teal-500/20 focus:border-teal-500` |

### Glassmorphism トークン（CSS 変数）

| トークン | 値 | 用途 |
|---------|-----|------|
| `--glass-bg` | `rgba(255, 255, 255, 0.72)` | カード・サイドバー背景 |
| `--glass-border` | `rgba(255, 255, 255, 0.45)` | Glass 要素のボーダー |
| `--glass-blur` | `16px` | backdrop-blur の強度 |

```css
/* app.css の @layer components で定義 */
.glass {
  background: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-border);
}
```

### カテゴリカラー（タスク）

| カテゴリ | テキスト | バッジ背景 | バー色 |
|----------|----------|-----------|--------|
| 健康 | `text-emerald-600` | `bg-emerald-50` | `bg-emerald-500` |
| 学習 | `text-amber-600` | `bg-amber-50` | `bg-amber-500` |
| 生活 | `text-slate-600` | `bg-slate-100` | `bg-slate-400` |
| メンタル | `text-violet-600` | `bg-violet-50` | `bg-violet-500` |
| 仕事 | `text-blue-600` | `bg-blue-50` | `bg-blue-500` |
| 個人 | `text-pink-600` | `bg-pink-50` | `bg-pink-500` |

### ステータスカラー（タスク・ゴール）

| ステータス | バッジ | テキスト |
|-----------|--------|---------|
| 進行中 / アクティブ | `bg-blue-50` | `text-blue-600` |
| 完了 | `bg-emerald-50` | `text-emerald-600` |
| 中断 | `bg-amber-50` | `text-amber-700` |
| アーカイブ | `bg-slate-100` | `text-slate-500` |
| 未着手 | `bg-slate-50` | `text-slate-500` |
| 高優先度 | `bg-red-50` | `text-red-600` |
| 中優先度 | `bg-amber-50` | `text-amber-600` |
| 低優先度 | `bg-slate-50` | `text-slate-500` |

### セマンティックカラートークン（CSS 変数）

`app.css` で定義する shadcn/ui 互換の CSS 変数。直接カラーコードを書かず、トークンを使用する。

```tsx
// ✅ トークンを使う
className="bg-background text-foreground border-border"
className="text-muted-foreground bg-muted"

// ✅ ブランドカラーは Tailwind ユーティリティを使用
className="bg-teal-600 text-white"
className="bg-orange-500 text-white"

// ✅ Glass スタイルはユーティリティクラスを使用
className="glass rounded-2xl shadow-card"

// ❌ 生のカラーコードは使わない
className="bg-[#0D9488]"
```

### CSS 変数一覧（app.css）

| トークン | ライトモード | 用途 |
|---------|-------------|------|
| `--background` | ソフトティールグラデーション | ページ全体の背景 |
| `--foreground` | `oklch(0.145 0 0)` | 本文テキスト |
| `--card` | `rgba(255,255,255,0.72)` | Glass カード背景 |
| `--muted` | `oklch(0.97 0 0)` | 控えめな背景 |
| `--muted-foreground` | `oklch(0.556 0 0)` | 補足テキスト |
| `--border` | `rgba(255,255,255,0.45)` | ボーダー |
| `--destructive` | `oklch(0.577 0.245 27.325)` | 危険アクション |
| `--radius` | `0.625rem` | 基準ラジウス |

---

## 3. シャドウ

CSS 変数で定義し、Tailwind のカスタムクラスとして参照する。

| トークン / クラス | 値 | 用途 |
|-----------------|-----|------|
| `shadow-card` | `0 4px 24px rgba(13,148,136,0.10)` | 標準カード |
| `shadow-card-hover` | `0 12px 40px rgba(13,148,136,0.18)` | カードホバー時 |
| `shadow-glow` | `0 0 20px rgba(13,148,136,0.25)` | CTA ボタンホバー |
| `shadow-sm` | Tailwind デフォルト | 軽量な影 |
| `shadow-lg` | Tailwind デフォルト | ポップオーバー・ドロップダウン |

---

## 4. アニメーション・トランジション

### アニメーショントークン（CSS 変数）

| トークン | 値 | 用途 |
|---------|-----|------|
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | ボタンプレス・バウンス |
| `--ease-smooth` | `cubic-bezier(0.4, 0, 0.2, 1)` | 標準トランジション |
| `--duration-fast` | `150ms` | ホバー・色変化 |
| `--duration-base` | `250ms` | 標準アニメーション |
| `--duration-slow` | `350ms` | ページ遷移・モーダル |

### ユーティリティクラス（`@layer components`）

| クラス | 定義 | 用途 |
|--------|------|------|
| `.card-interactive` | `hover:-translate-y-1 hover:shadow-card-hover transition-all duration-300` | クリッカブルなカード |
| `.hover-lift` | `hover:-translate-y-0.5 transition-transform duration-200` | 軽量なホバーリフト |
| `.btn-press` | `active:scale-[0.97] active:translate-y-0 transition-transform` | ボタンのプレス感 |

### トランジション使い分け

| 用途 | クラス |
|------|--------|
| 色の変化（ホバー・アクティブ） | `transition-colors duration-fast` |
| 複合プロパティの変化 | `transition-all duration-base` |
| 進捗バーの伸長 | `transition-all duration-700` |
| トグルスイッチの移動 | `transition-transform duration-200` |
| モーダル・ドロップダウン | `tw-animate-css` ライブラリを使用 |
| カードホバーリフト | `.card-interactive` |

### `prefers-reduced-motion` 対応

全アニメーションを `motion-safe:` prefix または CSS メディアクエリで制御する。

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 5. タイポグラフィ

### フォント

```css
--font-sans: "Noto Sans JP", "Inter", ui-sans-serif, system-ui, sans-serif,
             "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
```

- **日本語**: Noto Sans JP（Google Fonts から読み込み）
- **英数字**: Inter（Noto Sans JP のフォールバック前に配置）
- `index.html` の `<head>` に Google Fonts リンクを追加

### テキストスケール

| クラス | サイズ | 用途 |
|--------|--------|------|
| `text-xs` | 12px | 補足情報（サブラベル・タイムスタンプ・バッジ） |
| `text-sm` | 14px | ナビゲーション・ラベル・カード本文（標準） |
| `text-base` | 16px | フォーム入力値・強調テキスト |
| `text-lg` | 18px | カードタイトル・セクション見出し |
| `text-2xl` | 24px | ページ見出し |
| `text-3xl` | 30px | 統計の大きな数字 |
| `text-6xl` | 60px | 認証画面左パネルの大見出し |

### フォントウェイト

| クラス | 用途 |
|--------|------|
| `font-medium` | ナビゲーション・UI テキスト |
| `font-semibold` | バッジ・カードサブタイトル・ラベル |
| `font-bold` | ページ見出し・数値・CardTitle |

### 数値表示

数値・日付など等幅が必要な箇所には `tabular-nums` を付与する。

---

## 6. スペーシング

Tailwind のデフォルト 4px 基準スケールを使用。

| 値 | px | 主な用途 |
|----|-----|---------|
| `gap-1` | 4px | アイコンとラベルの隙間（最小） |
| `gap-1.5` | 6px | ボタン内アイコンとテキスト |
| `gap-2` | 8px | フォーム項目内（ラベル↔入力） |
| `gap-3` | 12px | リスト項目・バッジ群 |
| `gap-4` | 16px | カード内セクション間 |
| `gap-6` | 24px | ページセクション間（標準） |
| `gap-8` | 32px | サイドバー幅広レイアウト間 |

### レスポンシブ余白（全ページ共通）

```tsx
// ページコンテナの余白パターン
className="px-4 py-4 sm:px-6 sm:py-6 lg:px-10"
```

---

## 7. ボーダーラジウス

| クラス | 用途 |
|--------|------|
| `rounded-lg` | ボタン・小さなバッジ・ドロップダウン |
| `rounded-xl` | タブ・フィルター・インプット周辺のコンテナ |
| `rounded-2xl` | カード・モーダル・大きなコンテナ |
| `rounded-full` | アバター・pill バッジ・トグル |

---

## 8. コンポーネントパターン

### 8-1. ページヘッダー

全ページで統一されたヘッダーパターン。アイコン・タイトル・説明文の 3 要素で構成。

```tsx
<div className="mb-6 flex flex-col gap-1">
  <div className="flex items-center gap-2.5">
    <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 shadow-sm">
      <SomeIcon className="size-5 text-white" />
    </div>
    <h1 className="text-2xl font-bold tracking-tight">ページタイトル</h1>
  </div>
  <p className="text-muted-foreground text-sm sm:ml-[50px]">
    ページの簡単な説明文
  </p>
</div>
```

- モバイルでは説明文のインデントを外す（`sm:ml-[50px]`）
- アクションボタンがある場合は縦積みパターン A（§ 10）を使用

### 8-2. フィルタータブ

ステータス・カテゴリ切り替えに使う共通タブ UI。

**3 項目以下の場合**:

```tsx
<div className="flex gap-1 rounded-xl bg-muted p-1">
  {filters.map(({ value, label }) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={cn(
        "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
        filter === value
          ? "bg-background shadow-sm text-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  ))}
</div>
```

**4 項目以上の場合**（横スクロール対応）:

```tsx
<div className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
  {filters.map(({ value, label }) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={cn(
        "shrink-0 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
        filter === value
          ? "bg-background shadow-sm text-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  ))}
</div>
```

### 8-3. サマリーカード（KPI）

ページ上部に表示する KPI カード群。

```tsx
<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
  <div className="glass flex flex-col gap-1 rounded-xl p-4 shadow-card">
    <div className="flex items-center gap-2">
      <div className="size-2 rounded-full bg-emerald-500" />
      <span className="text-sm font-semibold text-emerald-600">ラベル</span>
    </div>
    <span className="text-2xl font-bold">42</span>
    <span className="text-xs text-muted-foreground">補足テキスト</span>
  </div>
</div>
```

### 8-4. カード（標準 Glass）

情報をまとめる基本コンテナ。Glassmorphism スタイル適用。

```tsx
<div className="glass rounded-2xl shadow-card">
  <div className="border-b border-white/30 px-4 py-4 sm:px-6">
    <h3 className="font-semibold">セクションタイトル</h3>
    <p className="text-xs text-muted-foreground">補足説明</p>
  </div>
  <div className="px-4 py-4 sm:px-6 sm:pb-6">
    {/* コンテンツ */}
  </div>
</div>
```

セクションヘッダーにアイコンを付ける場合:

```tsx
<div className="flex items-center gap-3 border-b border-white/30 px-4 py-5 sm:px-6">
  <div className="flex size-8 items-center justify-center rounded-lg bg-teal-50">
    <SomeIcon className="size-4 text-teal-600" />
  </div>
  <div>
    <h3 className="font-semibold">セクションタイトル</h3>
    <p className="text-xs text-muted-foreground">補足説明</p>
  </div>
</div>
```

### 8-5. インタラクティブカード

クリック・ナビゲーション可能なカード。ホバーリフト付き。

```tsx
<div className="glass card-interactive rounded-xl shadow-card">
  {/* コンテンツ */}
</div>
```

### 8-6. Primary ボタン

```tsx
<button className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-teal-700 hover:shadow-glow btn-press disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none">
  アクション
</button>
```

### 8-7. CTA ボタン（Accent）

```tsx
<button className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-glow btn-press">
  <Plus className="size-4" />
  新規作成
</button>
```

### 8-8. Outline ボタン

```tsx
<button className="rounded-xl border border-teal-300 px-4 py-2.5 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50">
  キャンセル
</button>
```

### 8-9. バッジ

```tsx
{/* カテゴリバッジ */}
<span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
  健康
</span>

{/* ステータスバッジ */}
<span className="flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
  <span className="size-1.5 rounded-full bg-blue-500" />
  進行中
</span>
```

### 8-10. 進捗バー

```tsx
<div className="h-2 flex-1 overflow-hidden rounded-full bg-teal-100/50">
  <div
    className="h-full rounded-full bg-teal-500 transition-all duration-700"
    style={{ width: `${rate}%` }}
  />
</div>
```

### 8-11. アラートバナー

```tsx
{/* 警告（amber） — Glass スタイル */}
<div className="flex w-full items-center gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 backdrop-blur-sm sm:px-5">
  <span className="size-2 shrink-0 rounded-full bg-amber-400" />
  <span className="text-sm font-semibold text-amber-700">警告メッセージ</span>
</div>

{/* 情報（teal） */}
<div className="flex items-start gap-2 rounded-xl bg-teal-50/80 px-4 py-3 backdrop-blur-sm">
  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-600" />
  <p className="text-xs text-teal-700">ヒントやセキュリティ情報のテキスト</p>
</div>
```

### 8-12. フォーム

```tsx
<form className="flex flex-col gap-5 px-4 py-4 sm:px-6 sm:py-6">
  <div className="flex flex-col gap-2">
    <Label htmlFor="fieldId">ラベル</Label>
    <Input
      id="fieldId"
      placeholder="プレースホルダー"
      className="h-11 rounded-xl bg-white/80 backdrop-blur-sm border-teal-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
      aria-invalid={!!errors.fieldId}
    />
    {errors.fieldId && (
      <p className="text-sm text-destructive">{errors.fieldId.message}</p>
    )}
  </div>
  <div className="flex justify-end pt-1">
    <Button type="submit" disabled={isSubmitting}>
      {isSubmitting ? "保存中..." : "変更を保存"}
    </Button>
  </div>
</form>
```

### 8-13. トグルスイッチ

```tsx
<button
  role="switch"
  aria-checked={checked}
  onClick={() => onChange(!checked)}
  className={cn(
    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200",
    checked ? "bg-teal-500" : "bg-muted",
  )}
>
  <span
    className={cn(
      "inline-block size-4 rounded-full bg-white shadow transition-transform duration-200",
      checked ? "translate-x-6" : "translate-x-1",
    )}
  />
</button>
```

### 8-14. モーダル

```tsx
{/* オーバーレイ */}
<div className="bg-black/30 backdrop-blur-sm" />

{/* パネル */}
<div className="glass w-[calc(100vw-2rem)] max-w-md rounded-2xl shadow-2xl sm:w-full">
  {/* コンテンツ */}
</div>
```

---

## 9. レイアウト

### 9-1. 認証済み画面（AppLayout）

```
デスクトップ（md 以上）:
┌──────────────────────────────────────────────────┐
│ Sidebar (w-60)      │  Main (flex-1)             │
│ glass backdrop-blur │                            │
│                     │  bg: ソフトティール          │
│ Logo (h-14)         │  グラデーション背景           │
│ ─────────────────── │  overflow-y-auto           │
│ Navigation (flex-1) │                            │
│ ─────────────────── │  max-w-4xl mx-auto         │
│ User Area           │  px-4 sm:px-6 py-6         │
└──────────────────────────────────────────────────┘

モバイル（md 未満）:
┌──────────────────────────────────────────────────┐
│ [☰]  Momentio                 ← モバイルヘッダー   │
├──────────────────────────────────────────────────┤
│                                                  │
│  Main (全幅)                                      │
│  px-4 py-4                                       │
│                                                  │
└──────────────────────────────────────────────────┘
（サイドバーはオーバーレイで開閉）
```

- 背景: `linear-gradient(135deg, #f0fdfa 0%, #e8f4f0 50%, #f0f9ff 100%)`
- サイドバー: `glass border-r border-white/40`
- メイン: `flex-1 overflow-y-auto`

### 9-2. 認証画面（ログイン・サインアップ）

```
デスクトップ（lg 以上）:
┌─────────────────────┬──────────────────────────┐
│  BrandPanel         │  認証フォーム             │
│  (hidden lg:flex)   │  (w-full lg:w-1/2)       │
│                     │                          │
│  bg: teal gradient  │  glass card              │
│                     │  max-w-md mx-auto        │
└─────────────────────┴──────────────────────────┘

モバイル（lg 未満）:
┌──────────────────────────────────────────────────┐
│  ロゴ + キャッチコピー（コンパクト版）               │
│  認証フォーム（glass card, 全幅）                   │
│  px-4 py-8                                       │
└──────────────────────────────────────────────────┘
```

- BrandPanel: `bg-gradient-to-br from-teal-500 via-teal-600 to-teal-700`

### 9-3. ページコンテンツ構成

各ページの標準的な構成:

```tsx
<div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6 lg:px-10">
  {/* 1. ページヘッダー（パターン 8-1） */}
  {/* 2. コントロール（タブ・フィルター・セレクター） */}
  {/* 3. サマリーカード（パターン 8-3） */}
  {/* 4. メインコンテンツ（リスト・グラフ・フォーム） */}
</div>
```

---

## 10. レスポンシブ設計

### ブレークポイント戦略

| ブレークポイント | 幅 | レイアウト方針 |
|----------------|-----|--------------|
| デフォルト | 〜639px | シングルカラム・縦積み・ハンバーガーメニュー |
| `sm` | 640px〜 | 余白拡大・KPI 4 列化 |
| `md` | 768px〜 | サイドバー表示・2 カラム開始 |
| `lg` | 1024px〜 | フル幅サイドバー・認証 BrandPanel 表示・余白最大化 |

### 横断的なレスポンシブパターン

#### パターン A: ヘッダー + アクションボタンの縦積み

適用: Summary, WeeklyReviews, TaskGoals のヘッダー

```tsx
{/* モバイルで縦積み、デスクトップで横並び */}
<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
  <h1 className="text-2xl font-bold">タイトル</h1>
  <button>アクション</button>
</div>
```

#### パターン B: フィルタータブ + アクションボタンの分離

適用: TaskGoals, TaskGoalDetail の StatusFilter

```tsx
{/* モバイルで2段、デスクトップで横一列 */}
<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
  <div className="flex flex-1 gap-1 overflow-x-auto rounded-xl bg-muted p-1">
    {/* タブ */}
  </div>
  <button className="w-full shrink-0 sm:w-auto">新規作成</button>
</div>
```

#### パターン C: group-hover → モバイル常時表示

適用: TaskList, Home のタスク行アクションボタン

```tsx
{/* タッチデバイスでは常時表示、デスクトップはホバーで表示 */}
<div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
  <button>編集</button>
  <button>削除</button>
</div>
```

#### パターン D: 2 カラム → シングルカラム

適用: TaskGoalDetail, WeeklyReviewDetail

```tsx
{/* デフォルトシングルカラム → lg で 2 カラム */}
<div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
  <aside>{/* サイドバー */}</aside>
  <main>{/* メインコンテンツ */}</main>
</div>
```

### モバイル操作性ガイドライン

| 項目 | 基準 |
|------|------|
| タップ領域 | 最小 44×44px（`min-h-11 min-w-11` 相当） |
| フィルタータブ | 4 項目以上で `overflow-x-auto` + `shrink-0` |
| ドロップダウンメニュー | `max-w-[calc(100vw-2rem)]` ではみ出し防止 |
| モーダル | `w-[calc(100vw-2rem)] max-h-[90vh]` + 内部スクロール |
| グリッドレイアウト | 2 列以上は `md:` or `lg:` プレフィックス必須 |
| 固定幅要素 | `w-full sm:w-48` のようにモバイルで全幅 → デスクトップで固定幅 |

### ページ別レスポンシブ仕様

| ページ | デスクトップ | モバイル | 注意点 |
|--------|------------|---------|--------|
| Home | シングルカラム | シングルカラム | タスク行アクションをモバイル常時表示 |
| TaskLayout | max-w-4xl | 全幅 | 説明文インデント解除 |
| TaskInbox | シングルカラム | シングルカラム | QuickAddForm 横並び維持、メニュー位置調整 |
| TaskGoals | シングルカラム | シングルカラム | フィルター + ボタン 2 段分離 |
| TaskGoalDetail | 2 カラム（lg） | シングルカラム | マイルストーン → タスクの縦積み |
| Summary | シングルカラム | シングルカラム | ヘッダーバナー余白調整 |
| WeeklyReviews | シングルカラム | シングルカラム | ヘッダー縦積み |
| WeeklyReviewDetail | 2 カラム（lg） | シングルカラム | **最重要修正**：grid-cols-1 lg:grid-cols-2 |
| Settings | 2 カラム（lg） | タブ横スクロール | DatePicker 全幅化 |
| Login/Signup | BrandPanel + フォーム | フォームのみ | コンパクトロゴ表示 |

---

## 11. ナビゲーション

### サイドバー（認証済み）

```
Logo エリア (h-14)
  └─ アイコン: bg-teal-600 rounded-xl shadow-sm
  └─ テキスト: font-semibold tracking-tight

ナビアイテム
  └─ 非アクティブ: text-muted-foreground hover:bg-teal-50/60 hover:text-teal-700
  └─ アクティブ: border-l-2 border-teal-500 bg-teal-50/80 font-semibold text-teal-700

ユーザーエリア
  └─ bg-teal-50/60 rounded-xl
```

### ナビ項目一覧

| ページ | アイコン | パス |
|--------|----------|------|
| 今日やること | `LayoutDashboard` | `/home` |
| タスク管理 | `FolderKanban` | `/task/inbox` |
| サマリー | `Lightbulb` | `/summary` |
| 設定 | `Settings` | `/settings` |

---

## 12. アイコン

**ライブラリ**: `lucide-react`

### サイズ規則

| 用途 | クラス |
|------|--------|
| ナビ・ボタン内（標準） | `size-4` |
| ページヘッダーアイコンコンテナ内 | `size-5` |
| カードセクションヘッダー内 | `size-4` |
| 認証画面左パネル（大） | `size-6` |
| サマリーカード・大アイコン | `size-5` または `size-6` |

### アイコンのみのボタン

タップ領域確保のため `size-9`（36px）以上のコンテナで囲む。`aria-label` を必ず付与する。

```tsx
<button
  className="flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-muted"
  aria-label="パスワードを表示"
>
  <Eye className="size-4" />
</button>
```

---

## 13. アクセシビリティ

- フォーカスリング: `focus-visible:ring-2 focus-visible:ring-teal-500/30`
- エラー状態: `aria-invalid` 属性を使用
- アイコンのみのボタン: `aria-label` を必ず付与
- 無効状態: `disabled:opacity-50 disabled:pointer-events-none`
- トグル: `role="switch"` + `aria-checked`
- スクリーンリーダー向け非表示: `sr-only`
- モーション軽減: `prefers-reduced-motion` でアニメーション無効化

---

## 14. 更新ルール

コードを変更したときは、対応箇所を必ず更新してください。

| 変更内容 | 更新箇所 |
|---------|---------|
| ブランドカラーの変更 | `このファイルの § 2` + 全コンポーネントの Tailwind クラス |
| CSS 変数（カラートークン）の変更 | `frontend/app/app.css` + `このファイルの § 2` |
| 新しいコンポーネントパターンを追加 | `このファイルの § 8` |
| ナビ項目の追加・変更 | `frontend/app/constants/navigation.ts` + `このファイルの § 11` |
| 新しいアイコンを追加 | `このファイルの § 12` |
| レイアウト構造の変更 | `frontend/app/layouts/` + `このファイルの § 9` |
| レスポンシブ設計の変更 | `このファイルの § 10` |
