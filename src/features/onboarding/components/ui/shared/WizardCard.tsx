import { ProgressBar } from "./ProgressBar";
import { SkipButton } from "./SkipButton";

type Props = {
  currentStep: number;
  totalSteps: number;
  onGlobalSkip: () => void;
  isGlobalSkipping?: boolean | undefined;
  children: React.ReactNode;
  footer?: React.ReactNode | undefined;
};

/**
 * オンボーディングウィザードの共通カード枠。
 * 各 Step は body / footer を埋めるだけで統一感のあるレイアウトになる。
 */
export const WizardCard = ({
  currentStep,
  totalSteps,
  onGlobalSkip,
  isGlobalSkipping,
  children,
  footer,
}: Props) => (
  <div className="flex min-h-dvh items-center justify-center bg-stone-50 px-4 py-8">
    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
      {/* ヘッダー */}
      <div className="flex items-center justify-between bg-stone-900 px-5 py-3">
        <span className="text-xs font-bold tracking-wider text-orange-300">
          STEP {currentStep} / {totalSteps}
        </span>
        <SkipButton onClick={onGlobalSkip} disabled={isGlobalSkipping} />
      </div>

      <ProgressBar currentStep={currentStep} totalSteps={totalSteps} />

      {/* ボディ */}
      <div className="min-h-[280px] px-6 py-8">{children}</div>

      {/* フッター */}
      {footer && (
        <div className="flex justify-end gap-2 border-t border-stone-200 bg-stone-50 px-5 py-3">
          {footer}
        </div>
      )}
    </div>
  </div>
);
