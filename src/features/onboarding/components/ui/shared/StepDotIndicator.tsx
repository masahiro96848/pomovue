import { cn } from "@shared/lib/utils";

type Props = {
  currentStep: number;
  totalSteps: number;
};

/**
 * ステップごとのドットインジケーター。
 * 完了済みは塗りつぶし、現在ステップは横長 pill、未来はミュート。
 */
export const StepDotIndicator = ({ currentStep, totalSteps }: Props) => (
  <div className="flex items-center gap-1.5" aria-label={`ステップ ${currentStep} / ${totalSteps}`}>
    {Array.from({ length: totalSteps }).map((_, index) => {
      const stepNum = index + 1;
      const isActive = stepNum === currentStep;
      const isPast = stepNum < currentStep;
      return (
        <div
          key={stepNum}
          className={cn(
            "h-2 rounded-full transition-all duration-300",
            isActive && "bg-primary w-8",
            isPast && "bg-primary w-2",
            !isActive && !isPast && "bg-muted w-2",
          )}
        />
      );
    })}
  </div>
);
