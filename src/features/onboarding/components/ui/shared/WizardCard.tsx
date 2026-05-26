import { ProgressBar } from "./ProgressBar";
import { SkipButton } from "./SkipButton";

type Props = {
  currentStep: number;
  totalSteps: number;
  /** ヘッダ左のラベル。デフォルトは "STEP X / Y"。完了画面では "✓ 完了" 等を渡す */
  headerLabel?: string | undefined;
  /** 前ステップに戻る。渡されない場合は「戻る」ボタンを非表示にする */
  onBack?: (() => void) | undefined;
  /** 渡されない場合は右上のスキップボタンを非表示にする */
  onGlobalSkip?: (() => void) | undefined;
  isGlobalSkipping?: boolean | undefined;
  /** 戻る・スキップ・次へなどフッターのボタン操作を一時的に無効化する */
  isLocked?: boolean | undefined;
  children: React.ReactNode;
  /** フッター右側に配置する操作ボタン群（スキップ・次へなど） */
  footer?: React.ReactNode | undefined;
};

/**
 * オンボーディングウィザードの共通カード枠。
 * 各 Step / 完了画面は body / footer を埋めるだけで統一感のあるレイアウトになる。
 */
export const WizardCard = ({
  currentStep,
  totalSteps,
  headerLabel,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
  isLocked,
  children,
  footer,
}: Props) => {
  const label = headerLabel ?? `STEP ${currentStep} / ${totalSteps}`;
  const hasFooterRow = footer !== undefined || onBack !== undefined;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-stone-50 px-4 py-8">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between bg-stone-900 px-5 py-3">
          <span className="text-xs font-bold tracking-wider text-orange-300">{label}</span>
          {onGlobalSkip && <SkipButton onClick={onGlobalSkip} disabled={isGlobalSkipping} />}
        </div>

        <ProgressBar currentStep={currentStep} totalSteps={totalSteps} />

        {/* ボディ */}
        <div className="min-h-[280px] px-6 py-8">{children}</div>

        {/* フッター */}
        {hasFooterRow && (
          <div className="flex items-center border-t border-stone-200 bg-stone-50 px-5 py-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                disabled={isLocked}
                className="text-xs text-stone-500 transition hover:text-stone-900 disabled:opacity-50"
              >
                ← 戻る
              </button>
            )}
            {footer && <div className="ml-auto flex gap-2">{footer}</div>}
          </div>
        )}
      </div>
    </div>
  );
};
