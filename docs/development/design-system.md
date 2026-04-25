# デザインシステム

**更新日**: 2026-04-25

> このドキュメントは Pomovue のデザインシステムの唯一の情報源（Single Source of Truth）です。
> 新しいページ・コンポーネントを実装するときは必ずここを参照し、一貫性を保ってください。

---

## 1. デザイン原則

| 原則 | 内容 |
|------|------|
| **Warm & Inviting** | 暖色ベースのカラーパレットで親しみやすい印象を作る |
| **Orange Accent** | Primary: Warm Orange を唯一のアクセントカラーとして使用 |
| **トークン駆動** | カラー・スペーシングを CSS 変数（oklch）で一元管理し、ハードコードカラーを排除する |
| **モバイルファースト** | デフォルトをモバイル幅で設計し、`sm:` `md:` `lg:` で段階的に拡張する |
| **Duolingo インスパイア** | 累積データ・ストリーク・達成感を強調するゲーミフィケーション的 UI |
| **日本語 UI 優先** | Plus Jakarta Sans + M PLUS Rounded 1c で丸みのある可読性を確保する |
| **アクセシブル** | `prefers-reduced-motion` 対応、最小タップ領域 44px、フォーカスリング必須 |

---

## 2. カラーシステム

### 2-1. テーマ: "Warm Orange"

CSS 変数は `src/styles/globals.css` で oklch 関数を使って定義。ハードコードした HEX / RGB は使用禁止。

#### ライトモード

| トークン | oklch 値 | 用途 |
|---------|----------|------|
| `--background` | `oklch(0.985 0.012 85)` | ページ全体の背景（暖かいベージュ系） |
| `--foreground` | `oklch(0.17 0.025 260)` | 本文テキスト |
| `--card` | `oklch(0.995 0.006 85)` | カード背景（ほぼ白・微暖色） |
| `--card-foreground` | `oklch(0.17 0.025 260)` | カード内テキスト |
| `--primary` | `oklch(0.705 0.188 45)` | **Warm Orange** — アクション・アクセント・統計の強調 |
| `--primary-foreground` | `oklch(0.99 0.006 85)` | Primary 上のテキスト（白系） |
| `--secondary` | `oklch(0.94 0.014 80)` | 二次的な背景 |
| `--muted` | `oklch(0.945 0.013 80)` | 控えめな背景（フィルター・無効状態） |
| `--muted-foreground` | `oklch(0.5 0.018 80)` | 補足テキスト・ラベル |
| `--border` | `oklch(0.91 0.014 80)` | ボーダー |
| `--destructive` | `oklch(0.58 0.18 22)` | 危険アクション（削除） |
| `--ring` | `oklch(0.635 0.21 42)` | フォーカスリング |

#### ダークモード

| トークン | oklch 値 |
|---------|----------|
| `--background` | `oklch(0.2 0.018 260)` |
| `--foreground` | `oklch(0.96 0.01 85)` |
| `--primary` | `oklch(0.75 0.17 52)` |
| その他 | `globals.css` の `.dark` セクション参照 |

### 2-2. カラー使用ルール

```tsx
// ✅ セマンティックトークンを使う
className="bg-background text-foreground border-border"
className="text-primary bg-primary/20"
className="text-muted-foreground bg-muted"

// ✅ Primary のオパシティバリエーション
className="bg-primary"        // 100% — ボタン・バッジ
className="bg-primary/75"     // 75%
className="bg-primary/45"     // 45%
className="bg-primary/20"     // 20% — アイコン背景・ヒーロー
className="bg-primary/15"     // 15% — グラデーション起点

// ❌ ハードコードカラーは禁止
className="bg-red-50 text-red-600"      // NG
className="bg-blue-50 text-blue-700"    // NG
className="bg-emerald-50"               // NG
className="bg-[#F97316]"                // NG
```

**例外**: ゴールカラー（ユーザー設定のHEX）は `style={{ backgroundColor: goal.color }}` で動的に適用する。

### 2-3. ステータス・セマンティックカラー

ハードコードカラーではなく、primary のオパシティ or muted 系で統一する。

| 用途 | 推奨クラス |
|------|----------|
| アクティブ状態 | `text-primary` |
| 完了状態 | `text-muted-foreground` |
| 警告・緊急 | `text-destructive` |
| 無効・アーカイブ | `text-muted-foreground/60` |
| 数値バッジ | `bg-primary/15 text-primary` |

---

## 3. フォント

```css
--font-sans: "Plus Jakarta Sans", "M PLUS Rounded 1c", ui-sans-serif, system-ui, sans-serif;
--font-brand: "M PLUS Rounded 1c", "Plus Jakarta Sans", ui-rounded, system-ui, sans-serif;
```

| 用途 | フォント |
|------|---------|
| 本文・UI テキスト | `font-sans`（デフォルト） |
| ブランドロゴ | `font-brand`（`.font-brand` クラス、weight: 900） |

---

## 4. タイポグラフィスケール

| クラス | 用途 |
|--------|------|
| `text-[11px]` | 凡例・サブラベル・トラッキングラベル |
| `text-xs` (12px) | 補足情報・タイムスタンプ・バッジ |
| `text-sm` (14px) | カード本文・ナビゲーション・ラベル |
| `text-base` (16px) | フォーム入力値・空状態メッセージ |
| `text-lg` (18px) | セクション見出し・サブ統計値 |
| `text-2xl` (24px) | ページ見出し・StatCard 数値 |
| `text-[28px]` | デスクトップページ見出し（`sm:text-[28px]`） |
| `text-4xl` / `text-5xl` | ヒーロー数値（ストリーク等）|
| `text-6xl` | 認証画面のキャッチコピー |

### 数値表示

数値・日付には `tabular-nums` を必ず付与する。大きな数値は `font-extrabold` または `font-bold`。

---

## 5. コンポーネントパターン

### 5-1. ページヘッダー

全ページ共通のヘッダーパターン。サブタイトル（英語ラベル） + タイトル + 説明文。

```tsx
<div className="mb-8">
  <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
    Insights
  </p>
  <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
    あなたの記録
  </h1>
  {/* 説明文がある場合 */}
  <p className="text-muted-foreground mt-1.5 max-w-prose text-sm leading-relaxed">
    説明テキスト
  </p>
</div>
```

### 5-2. ヒーローセクション（グラデーント）

ページの主要 KPI を目立たせるヒーローエリア。

```tsx
<div className="from-primary/15 via-primary/5 to-background flex items-center gap-8 rounded-2xl bg-gradient-to-br p-6 sm:p-8">
  <div className="flex items-center gap-4">
    <div className="bg-primary/20 flex size-14 items-center justify-center rounded-2xl sm:size-16">
      <PiFireBold className="text-primary size-7 sm:size-8" />
    </div>
    <div>
      <p className="text-foreground text-4xl leading-none font-extrabold tabular-nums sm:text-5xl">
        {value}
      </p>
      <p className="text-muted-foreground mt-1 text-sm font-medium">ラベル</p>
    </div>
  </div>
</div>
```

### 5-3. StatCard（統計カード）

```tsx
<div className="bg-card rounded-xl border px-4 py-4">
  <div className="mb-2 flex items-center gap-1.5">
    <PiLightningBold className="text-primary size-4" />
    <span className="text-muted-foreground text-[11px] font-medium">ラベル</span>
  </div>
  <p className="text-foreground text-2xl leading-none font-bold tabular-nums">
    {value}
    <span className="text-muted-foreground ml-1 text-xs font-normal">単位</span>
  </p>
</div>
```

グリッド配置: `grid grid-cols-2 gap-3 sm:grid-cols-4`

### 5-4. セクションカード

コンテンツを囲む標準カード。

```tsx
<div className="bg-card rounded-2xl border p-5 sm:p-6">
  <h3 className="text-foreground mb-5 text-base font-semibold">セクションタイトル</h3>
  {/* コンテンツ */}
</div>
```

ヘッダー付きバリエーション（border-b 区切り）:

```tsx
<div className="border-border bg-card rounded-2xl border">
  <div className="border-border flex items-center gap-2 border-b px-4 py-3 sm:px-5">
    <h3 className="text-foreground text-sm font-semibold">タイトル</h3>
  </div>
  <div className="px-4 py-4 sm:px-5">{children}</div>
</div>
```

### 5-5. リストカード

一覧表示で使うカード（ゴール一覧、レビュー一覧等）。

```tsx
<ul className="border-border bg-card divide-border flex flex-col divide-y rounded-xl border">
  {items.map((item) => (
    <li key={item.id}>
      <Link
        href={`/path/${item.id}`}
        className="group hover:bg-muted/40 flex items-center gap-4 px-4 py-4 transition-colors duration-150 sm:px-5"
      >
        {/* コンテンツ */}
        <PiCaretRight className="text-muted-foreground/40 group-hover:text-foreground size-4 shrink-0 transition-colors" />
      </Link>
    </li>
  ))}
</ul>
```

### 5-6. 空状態

```tsx
<div className="flex flex-col items-center justify-center gap-3 py-20">
  <div className="bg-muted flex size-12 items-center justify-center rounded-full">
    <SomeIcon className="text-muted-foreground size-6" />
  </div>
  <p className="text-foreground text-base font-medium">データがありません</p>
  <p className="text-muted-foreground text-sm">補足テキスト</p>
</div>
```

### 5-7. Primary ボタン

```tsx
<button className="bg-primary hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150">
  <PiPlusBold className="size-4" />
  アクション
</button>
```

### 5-8. フィルター（Pill タブ）

```tsx
<div className="hidden flex-1 items-center gap-2 sm:flex">
  {filters.map(({ value, label }) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
        isActive ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80",
      )}
    >
      {label}
    </button>
  ))}
</div>
```

### 5-9. バッジ

```tsx
{/* 数値バッジ */}
<span className="inline-flex items-center rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
  x{count}
</span>
```

### 5-10. 進捗バー

```tsx
<div className="bg-muted h-2 overflow-hidden rounded-full">
  <div
    className="bg-primary h-full rounded-full transition-all"
    style={{ width: `${percentage}%` }}
  />
</div>
```

---

## 6. ボーダーラジウス

| クラス | 用途 |
|--------|------|
| `rounded-sm` | カレンダーセル・ミニ要素 |
| `rounded-lg` | ボタン・バッジ |
| `rounded-xl` | StatCard・リストカード・入力周辺 |
| `rounded-2xl` | セクションカード・ヒーロー・モーダル |
| `rounded-full` | アバター・pill バッジ・トグル |

---

## 7. シャドウ

最小限のシャドウを使用。過度な影は避ける。

| 用途 | クラス |
|------|--------|
| StatCard・リストカード | `border` のみ（shadow なし） |
| ナビゲーションアクティブ | `shadow-sm` |
| アバター | `shadow-md` |
| ヒーロー数値のグロー | `shadow-[0_0_6px_var(--color-primary)]` |
| ポップオーバー・ドロップダウン | `shadow-lg` |

---

## 8. アイコン

**ライブラリ**: `react-icons/pi`（Phosphor Icons Duotone / Bold）

| 用途 | スタイル | サイズ |
|------|---------|--------|
| ナビゲーション | Duotone | `size-[18px]` |
| StatCard 内 | Bold | `size-4` |
| ヒーロー内 | Bold | `size-7 sm:size-8` |
| 空状態 | Duotone | `size-6` |
| ボタン内 | Bold | `size-4` |

---

## 9. レイアウト

### 9-1. 認証済み画面（AppLayout）

```
デスクトップ（md 以上）:
┌─────────────────────────────────────────────┐
│ Sidebar (w-60)     │  Main (flex-1)         │
│ bg-white           │  bg-background         │
│ border-r           │  overflow-y-auto       │
│                    │                        │
│ Logo               │  max-w-4xl mx-auto     │
│ Navigation         │  px-4 sm:px-6 py-6     │
│ User Area          │  sm:py-8 lg:px-10      │
│ Collapse Toggle    │                        │
└─────────────────────────────────────────────┘

モバイル（md 未満）:
┌─────────────────────────────────────────────┐
│ [☰]  Pomovue                                │  bg-card header h-14
├─────────────────────────────────────────────┤
│  Main (全幅)                                 │
│  bg-background                              │
│  px-4 py-6                                  │
└─────────────────────────────────────────────┘
```

- サイドバーはデスクトップで折りたたみ可能（w-60 ↔ w-16）
- アクティブナビ: `from-primary/15 to-primary/5 bg-gradient-to-r text-primary` + 左バー
- アバター: `bg-gradient-to-br from-orange-400 to-amber-500`

### 9-2. 認証画面（Login / Signup）

```
デスクトップ（lg 以上）:
┌─────────────────────┬──────────────────────┐
│  BrandPanel (w-1/2) │  フォーム (w-1/2)     │
│  gradient: yellow → │  bg-background       │
│  orange-400 →       │  max-w-sm mx-auto    │
│  orange-500         │                      │
└─────────────────────┴──────────────────────┘
```

BrandPanel: `bg-gradient-to-br from-yellow-400 via-orange-400 to-orange-500`
（装飾的な半透明サークル overlay あり）

### 9-3. ランディングページ

現在はプレースホルダー。今後実装時は以下に準拠:
- ヒーローセクションは Primary グラデーション使用
- CTA ボタンは `bg-primary text-white`
- BrandPanel と同じ暖色系トーン

### 9-4. ページコンテンツ構成

```tsx
<div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
  {/* 1. ページヘッダー（パターン 5-1） */}
  {/* 2. ヒーローセクション（パターン 5-2、該当ページのみ） */}
  {/* 3. StatCard グリッド（パターン 5-3） */}
  {/* 4. セクションカード群（パターン 5-4） */}
</div>
```

一覧ページは `max-w-3xl`、詳細ページは `max-w-4xl` を使用。

---

## 10. レスポンシブ設計

### ブレークポイント

| ブレークポイント | 幅 | レイアウト方針 |
|----------------|-----|--------------|
| デフォルト | 〜639px | シングルカラム・ハンバーガーメニュー |
| `sm` (640px) | 余白拡大・KPI 4 列化・見出しサイズアップ |
| `md` (768px) | サイドバー表示 |
| `lg` (1024px) | 認証 BrandPanel 表示・余白最大化 |

### モバイル操作性

| 項目 | 基準 |
|------|------|
| タップ領域 | 最小 44×44px |
| フィルタータブ | モバイルは `<select>` に切り替え |
| アクションボタン | `md:opacity-0 md:group-hover:opacity-100` でデスクトップはホバー表示 |
| モーダル | `w-[calc(100vw-2rem)] max-h-[90vh]` |

---

## 11. アニメーション

| 用途 | クラス |
|------|--------|
| 色の変化 | `transition-colors duration-150` |
| 進捗バー | `transition-all` |
| カードホバー | `transition-colors duration-150`（控えめ） |
| モーダル | `tw-animate-css` ライブラリ |

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 12. アクセシビリティ

- フォーカスリング: `outline-ring/50`（ベースレイヤーで全要素に適用）
- エラー状態: `aria-invalid` 属性
- アイコンのみのボタン: `aria-label` 必須
- 無効状態: `disabled:opacity-50 disabled:pointer-events-none`
- トグル: `role="switch"` + `aria-checked`
- スクリーンリーダー向け非表示: `sr-only`

---

## 13. ナビゲーション

### サイドバー項目

| ページ | アイコン | パス |
|--------|----------|------|
| ダッシュボード | `PiHouseDuotone` | `/dashboard` |
| タスク | `PiKanbanDuotone` | `/tasks` |
| ゴール | `PiTargetDuotone` | `/goals` |
| レビュー | `PiNotePencilDuotone` | `/review` |
| インサイト | `PiChartBarDuotone` | `/insights` |
| 設定 | `PiGearDuotone` | `/settings` |

---

## 14. 更新ルール

コードを変更したときは、対応箇所を必ず更新してください。

| 変更内容 | 更新箇所 |
|---------|---------|
| カラートークンの変更 | `src/styles/globals.css` + このファイルの § 2 |
| 新しいコンポーネントパターン | このファイルの § 5 |
| ナビ項目の追加・変更 | `src/constants/navigation.ts` + このファイルの § 13 |
| レイアウト構造の変更 | このファイルの § 9 |
| レスポンシブ設計の変更 | このファイルの § 10 |
