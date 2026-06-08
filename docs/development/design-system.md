# デザインシステム

**更新日**: 2026-05-31
**対象スタック**: shadcn/ui + Tailwind CSS v4（Phase 3 でも維持）

> このドキュメントは Growvie のデザインシステムの唯一の情報源（Single Source of Truth）です。
> 新しいページ・コンポーネントを実装するときは必ずここを参照し、一貫性を保ってください。

---

## 0. Phase 3 での位置づけ

Phase 3 (#482) でフレームワークは Next.js → **Vite + React Router v7** に変わるが、**UI レイヤー（shadcn/ui + Tailwind CSS v4 + Warm Orange トークン）はそのまま維持**する。デザインシステムは描画フレームワークから独立しているため、本ドキュメントの内容（カラートークン・コンポーネントパターン・レイアウト）は新スタックでも変更なく適用できる。

### 維持するもの / 変わるもの

| 項目 | Phase 3 での扱い |
|------|----------------|
| shadcn/ui コンポーネント | **維持**（`components/ui/` に配置、生成方法も同じ） |
| Tailwind CSS v4 + oklch トークン | **維持**（`globals.css` の CSS 変数定義はそのまま） |
| Warm Orange テーマ・タイポ・Phosphor アイコン | **維持** |
| ビルド経路 | Next.js のビルド → **Vite**（Tailwind は `@tailwindcss/vite` プラグイン経由で読み込む） |
| favicon / OGP 画像 | Next.js metadata 規約（`src/app/icon.svg` 等）→ **`public/` + `index.html` の `<head>`**（§16 参照） |

### Mobile（将来）との UI 分離方針

将来の Mobile（React Native）は Web の shadcn/ui コンポーネントを **共有しない**。Web（DOM / Tailwind クラス）と Mobile（ネイティブ）でレンダリング層が異なるため、コンポーネント実装は分離する。

| 区分 | 内容 |
|------|------|
| **共有する** | デザイン原則（§1）・カラーの意味づけ（Warm Orange / セマンティック）・命名・UX パターン（空状態に CTA 等） |
| **共有しない** | Tailwind クラス前提の JSX 実装（本ドキュメント §5 のコードは Web 専用） |

- カラートークンは「意味」を Single Source of Truth とし、Mobile では同じ意味を持つネイティブのテーマ値として再定義する（oklch/HEX の対応表を Mobile 着手時に用意）
- Mobile の具体的な UI 実装方針は React Native 着手時（反響次第）に別ドキュメントで確定する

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
| **初回ユーザーに安心感** | 空状態に CTA・ガイドを表示し、次のアクションを明確にする |
| **コンポーネント統一** | UI パーツは共通コンポーネント経由で使い、インラインスタイルの重複を排除する |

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
| `--muted-foreground` | `oklch(0.45 0.02 80)` | 補足テキスト・ラベル（WCAG AA コントラスト比 4.5:1 以上） |
| `--border` | `oklch(0.88 0.016 80)` | ボーダー（カード境界の明確化） |
| `--success` | `oklch(0.55 0.15 145)` | 完了・成功状態（緑系） |
| `--success-foreground` | `oklch(0.99 0 0)` | success 上のテキスト |
| `--warning` | `oklch(0.65 0.16 70)` | 注意・期限間近（アンバー系） |
| `--warning-foreground` | `oklch(0.25 0 0)` | warning 上のテキスト |
| `--info` | `oklch(0.6 0.12 240)` | 情報表示（ブルー系） |
| `--info-foreground` | `oklch(0.99 0 0)` | info 上のテキスト |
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

ハードコードカラー（`text-red-500` 等）は禁止。必ずセマンティックトークンを使用する。

| 用途 | 推奨クラス |
|------|----------|
| アクティブ状態 | `text-primary` |
| 完了・成功状態 | `text-success` |
| 期限間近（7日以内） | `text-warning` |
| 期日超過 | `text-destructive` |
| 警告・危険アクション | `text-destructive` |
| 情報表示 | `text-info` |
| 無効・アーカイブ | `text-muted-foreground/60` |
| 数値バッジ | `bg-primary/15 text-primary` |
| 成功バッジ | `bg-success/15 text-success` |

---

## 3. フォント

```css
--font-sans: "Plus Jakarta Sans", "M PLUS Rounded 1c", ui-sans-serif, system-ui, sans-serif;
--font-brand: "Comfortaa", "Plus Jakarta Sans", ui-rounded, system-ui, sans-serif;
```

| 用途 | フォント |
|------|---------|
| 本文・UI テキスト | `font-sans`（デフォルト） |
| ブランドロゴ | `font-brand`（`.font-brand` クラス、weight: 700・letter-spacing -0.01em） |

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

### スペーシング統一ルール

ページ内の余白を統一し、視認性を確保する。

| レベル | 値 | 用途 |
|--------|-----|------|
| ページヘッダー下 | `mb-8` | ヘッダー → コンテンツ（全ページ共通） |
| セクション間 | `gap-6` | セクションカード同士 |
| カード内セクション | `gap-4` | カード内の要素間 |
| インライン要素 | `gap-2` / `gap-3` | ラベルとアイコン等 |
| フォームフィールド間 | `space-y-5` | Label + Input のグループ間 |
| ラベルと入力 | `space-y-1.5` | Label → Input 間 |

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

### 5-7. Button（共通ボタン）

すべてのボタンは `components/ui/Button.tsx` の `<Button>` コンポーネント経由で使う。直接 `<button className="bg-primary ...">` を書くのは禁止。

```tsx
import { Button } from "@components/ui/Button";

// Primary（デフォルト）
<Button><PiPlusBold className="size-4" />新規ゴール</Button>

// アウトライン
<Button variant="outline">キャンセル</Button>

// ゴースト
<Button variant="ghost" size="icon"><PiPencilSimpleBold className="size-4" /></Button>

// 削除系ゴースト — ホバーで赤くなる
<Button variant="ghost-destructive"><PiTrashBold className="size-4" />削除</Button>

// 小さいアイコンボタン
<Button variant="ghost" size="icon-sm"><PiPlusBold className="size-4" /></Button>
```

**バリアント一覧**:

| variant | 用途 |
|---------|------|
| `default` | 主要アクション（CTA） |
| `outline` | キャンセル・二次アクション |
| `secondary` | 補助的なアクション |
| `ghost` | ツールバー・アイコンボタン |
| `destructive` | 削除確認ダイアログ内 |
| `ghost-destructive` | 削除ボタン（ホバーで赤くなる控えめなスタイル） |
| `link` | テキストリンク風ボタン |

| size | 用途 |
|------|------|
| `default` | 標準（h-9） |
| `sm` | コンパクト（h-8, text-xs） |
| `lg` | 大きめ（h-10） |
| `icon` | アイコンのみ（size-9） |
| `icon-sm` | 小さいアイコンのみ（size-8） |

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

### 5-11. PageHeader（共通ページヘッダー）

全ページで統一されたヘッダー。`components/shared/PageHeader.tsx` として実装。

```tsx
type PageHeaderProps = {
  englishLabel: string;    // "Goals", "Insights" 等
  title: string;           // "ゴール", "あなたの記録" 等
  description?: string;    // 補足テキスト（任意）
  action?: React.ReactNode; // 右側のアクションボタン（任意）
};

// 使用例
<PageHeader
  englishLabel="Goals"
  title="ゴール"
  description="取り組んでいることを束ね、終わるまでの道筋を見通す場所。"
  action={<Button><PiPlusBold className="size-4" />新規ゴール</Button>}
/>
```

**出力されるマークアップ**:

```tsx
<div className="mb-8 flex items-end justify-between gap-4">
  <div className="min-w-0 flex-1">
    <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
      {englishLabel}
    </p>
    <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
      {title}
    </h1>
    {description && (
      <p className="text-muted-foreground mt-1.5 max-w-prose text-sm leading-relaxed">
        {description}
      </p>
    )}
  </div>
  {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
</div>
```

### 5-12. PageLoading（共通ローディング）

データ取得中の汎用ローディング表示。`components/shared/PageLoading.tsx` として実装。

```tsx
<div className="flex flex-col items-center justify-center gap-3 py-20">
  <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
  <p className="text-muted-foreground text-sm font-medium">読み込み中...</p>
</div>
```

### 5-13. EmptyState（共通空状態）

データがない場合の表示。必ず **アイコン + メッセージ + 具体的なサブメッセージ** の3要素を含める。
CTA ボタンがある場合は追加する。`components/shared/EmptyState.tsx` として実装。

```tsx
type EmptyStateProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
};

// 使用例
<EmptyState
  icon={<PiFolderOpenDuotone className="text-muted-foreground size-6" />}
  title="まだゴールがありません"
  description="最初のゴールを設定して、作業を整理しましょう。"
  action={{ label: "ゴールを作成する", onClick: handleCreate }}
/>
```

**出力されるマークアップ**:

```tsx
<div className="flex flex-col items-center justify-center gap-3 py-20">
  <div className="bg-muted flex size-12 items-center justify-center rounded-full">
    {icon}
  </div>
  <p className="text-foreground text-base font-medium">{title}</p>
  <p className="text-muted-foreground max-w-xs text-center text-sm">{description}</p>
  {action && (
    <Button onClick={action.onClick} className="mt-1">
      {action.label}
    </Button>
  )}
</div>
```

**各画面の空状態メッセージ**:

| 画面 | title | description |
|------|-------|-------------|
| ゴール | まだゴールがありません | 最初のゴールを設定して、作業を整理しましょう。 |
| インサイト | まだデータがありません | ポモドーロを3回以上記録すると、集中パターンが見えてきます。 |
| タスク | 今日のタスクはまだありません | 右上の + ボタンからタスクを追加、または他の日からドラッグできます。 |
| レビュー | レビューはまだありません | 最初の1週間の記録が溜まると、自動でレビューが生成されます。 |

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

**インライン SVG は禁止**。すべてのアイコンは Phosphor Icons を使用する。

| 用途 | スタイル | サイズ |
|------|---------|--------|
| ナビゲーション | Duotone | `size-[18px]` |
| StatCard 内 | Bold | `size-4` |
| ヒーロー内 | Bold | `size-7 sm:size-8` |
| 空状態 | Duotone | `size-6` |
| ボタン内 | Bold | `size-4` |
| 編集アクション | Bold | `PiPencilSimpleBold` `size-4` |
| 削除アクション | Bold | `PiTrashBold` `size-4` |
| 再生 | Bold | `PiPlayBold` `size-4` |
| 一時停止 | Bold | `PiPauseBold` `size-4` |
| 停止 | Bold | `PiStopBold` `size-4` |
| スキップ | Bold | `PiSkipForwardBold` `size-4` |

```tsx
// ✅ Phosphor Icons を使う
import { PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";
<PiPencilSimpleBold className="size-4" />

// ❌ インライン SVG は禁止
<svg width="16" height="16" viewBox="0 0 24 24" ...>
  <path d="..." />
</svg>
```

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
│ [☰]  Growvie                                │  bg-card header h-14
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

BrandPanel の中身は「成長ストーリー」で構成する:

- 上部: ブランドロゴ（`BrandIcon` + `BrandWordmark`）
- 中央: キャッチコピー（title / subtitle は画面ごとに props で渡す）+ 価値訴求リスト（自動で記録 / 週末5分の振り返り）
- 下部: コピーライト

キャッチコピーは振り返り・成長コンセプトに統一する（ログイン「続けた分だけ、育っていく。」/ 新規登録「時間の使い方を、育てていく。」）。年輪リングはブランドの「o」リングモチーフと呼応させる。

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
| タスク | `PiKanbanDuotone` | `/tasks` |
| ゴール | `PiTargetDuotone` | `/goals` |
| レビュー | `PiNotePencilDuotone` | `/review` |
| インサイト | `PiChartBarDuotone` | `/insights` |
| 設定 | `PiGearDuotone` | `/settings` |

---

## 14. コーディングルール

### 14-1. cn() の必須利用

条件付きクラス名はテンプレートリテラル結合ではなく、必ず `cn()` を使う。

```tsx
import { cn } from "@lib/utils";

// ✅ cn() を使う
className={cn(
  "rounded-xl border p-3 transition-all duration-200",
  isDone
    ? "from-primary/10 to-primary/5 bg-gradient-to-r shadow-sm"
    : "bg-card shadow-sm hover:-translate-y-0.5 hover:shadow-md",
  !hasGoal && "border-l-border/50 border-l-2",
)}

// ❌ テンプレートリテラル結合は禁止
className={`rounded-xl ${isDone ? "bg-gradient-to-r" : "bg-card"} ${!hasGoal ? "border-l-2" : ""}`}
```

### 14-2. ボタンの統一

すべてのボタンは `<Button>` コンポーネントを使用する（section 5-7 参照）。

### 14-3. アイコンの統一

すべてのアイコンは Phosphor Icons を使用する。インライン SVG は禁止（section 8 参照）。

### 14-4. ハードコードカラー禁止

`text-red-500` / `bg-blue-50` / `bg-[#hex]` 等のハードコードカラーは禁止。
セマンティックトークン（`text-destructive` / `text-warning` / `text-success`）を使用する（section 2-3 参照）。

---

## 15. 更新ルール

コードを変更したときは、対応箇所を必ず更新してください。

| 変更内容 | 更新箇所 |
|---------|---------|
| カラートークンの変更 | `src/styles/globals.css` + このファイルの § 2 |
| 新しいコンポーネントパターン | このファイルの § 5 |
| ナビ項目の追加・変更 | `src/constants/navigation.ts` + このファイルの § 13 |
| レイアウト構造の変更 | このファイルの § 9 |
| レスポンシブ設計の変更 | このファイルの § 10 |
| ロゴ・favicon の変更 | このファイルの § 16 + アセットファイル |

---

## 16. ロゴ・favicon

### アイコンマーク

Growvie の頭文字「G」を白抜きにしたオレンジ角丸（squircle, `#E8722A`）バッジ。G の上部から 2 枚の緑の芽（`#9CCC65`）が伸び、「集中（G）から成長（芽）へ」を表す。ワードマークは Comfortaa 700。

### アセット一覧

| ファイル | サイズ | 用途 |
|----------|--------|------|
| `public/logo-icon.svg` | スケーラブル | アプリ内アイコンマーク / favicon |
| `public/logo-full.svg` | スケーラブル | アイコン + Comfortaa ワードマーク横並び |
| `public/images/icon.svg` | スケーラブル | PWA manifest / 通知 / sw.js |
| `public/images/apple-icon.png` | 180×180 | iOS ホーム画面 / PWA maskable（content scale 0.85） |

> Vite では Next.js の metadata ファイル規約（`src/app/icon.svg` 等の自動認識）は使わない。アセットは `public/` に置き、`index.html` の `<head>` で `<link rel="icon">` / `<link rel="apple-touch-icon">` / `<meta property="og:image">` を明示する。

### コンポーネント

| コンポーネント | 用途 |
|---------------|------|
| `BrandIcon` | アイコンマーク単体（favicon 相当） |
| `BrandWordmark` | テキストロゴ（「Growvie」） |
| `BrandLogo` | アイコン + テキスト（横並び） |

### 使用箇所

| 箇所 | コンポーネント |
|------|---------------|
| サイドバー展開時 | `BrandIcon` + `BrandWordmark` |
| サイドバー折りたたみ時 | `BrandIcon` のみ |
| モバイルヘッダー | `BrandLogo`（アイコン + テキスト） |
| 認証画面 BrandPanel | `BrandIcon` + `BrandWordmark` |
| LP ヘッダー | `BrandLogo`（アイコン + テキスト） |
