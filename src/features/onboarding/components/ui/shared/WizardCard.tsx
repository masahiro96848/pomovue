import { SkipButton } from "./SkipButton";
import { StepDotIndicator } from "./StepDotIndicator";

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
  /** 完了画面など、ドットインジケーターを隠して headerLabel だけにしたい場合 true */
  hideStepDots?: boolean | undefined;
  children: React.ReactNode;
  /** フッター右側に配置する操作ボタン群（スキップ・次へなど） */
  footer?: React.ReactNode | undefined;
};

/**
 * オンボーディングウィザードのカード本体。
 * ヘッダー（ステップインジケーター + ラベル）/ ボディ / フッターで構成。
 * 外側のレイアウト（背景・ブランドロゴ）は OnboardingPresenter 側で提供する。
 */
export const WizardCard = ({
  currentStep,
  totalSteps,
  headerLabel,
  onBack,
  onGlobalSkip,
  isGlobalSkipping,
  isLocked,
  hideStepDots,
  children,
  footer,
}: Props) => {
  const hasFooterRow = footer !== undefined || onBack !== undefined;

  return (
    <div className="bg-card border-border animate-in fade-in zoom-in-95 overflow-hidden rounded-2xl border shadow-xl duration-300 ease-out">
      {/* ヘッダー: ドットインジケーター + ラベル + スキップ */}
      <div className="from-primary/15 to-primary/5 border-border/60 flex items-center justify-between border-b bg-gradient-to-r px-6 py-5 sm:px-8">
        <div className="flex items-center gap-4">
          {!hideStepDots && <StepDotIndicator currentStep={currentStep} totalSteps={totalSteps} />}
          {headerLabel && (
            <span className="text-primary text-sm font-bold tracking-[0.16em] uppercase">
              {headerLabel}
            </span>
          )}
        </div>
        {onGlobalSkip && <SkipButton onClick={onGlobalSkip} disabled={isGlobalSkipping} />}
      </div>

      {/* ボディ */}
      <div className="min-h-[340px] px-6 pt-10 pb-6 sm:px-10 sm:pt-12 sm:pb-8 md:px-12">
        {children}
      </div>

      {/* フッター */}
      {hasFooterRow && (
        <div className="bg-card flex items-center px-6 pb-6 sm:px-8 sm:pb-8">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              disabled={isLocked}
              className="text-muted-foreground hover:text-foreground text-sm font-medium transition disabled:opacity-50"
            >
              ← 戻る
            </button>
          )}
          {footer && <div className="ml-auto flex gap-2">{footer}</div>}
        </div>
      )}
    </div>
  );
};
