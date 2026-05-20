"use client";

import { PiCheckBold, PiLightningBold, PiMinusBold, PiPlusBold, PiXBold } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

import type { TargetUnit } from "@external/dto/weekly-review/next-action.dto";

type ProposalCardProps = {
  text: string;
  goalId: string | null;
  targetValue: number;
  targetUnit: TargetUnit;
  source: "auto" | "manual";
  adopted: boolean | null;
  onAdopt: () => void;
  onSkip: () => void;
  onTargetValueChange: (value: number) => void;
  onTargetUnitChange: (unit: TargetUnit) => void;
};

const UNIT_LABELS: Record<TargetUnit, string> = {
  pomo: "pomo",
  hours: "時間",
};

export const ProposalCard = ({
  text,
  targetValue,
  targetUnit,
  source,
  adopted,
  onAdopt,
  onSkip,
  onTargetValueChange,
  onTargetUnitChange,
}: ProposalCardProps): React.JSX.Element => {
  const isDecided = adopted !== null;

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-all",
        adopted === true && "border-primary/30 bg-primary/5",
        adopted === false && "border-border bg-muted/50 opacity-60",
        adopted === null && "border-border bg-card",
      )}
    >
      {/* 提案テキスト */}
      <div className="mb-3 flex items-start gap-2">
        <PiLightningBold
          className={cn("mt-0.5 size-4 shrink-0", source === "auto" ? "text-primary" : "text-info")}
        />
        <p className="text-foreground text-sm leading-snug font-medium">{text}</p>
      </div>

      {/* 目標値カスタマイズ */}
      {!isDecided && (
        <div className="mb-3 flex items-center gap-3">
          {/* 数値 +/- */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => onTargetValueChange(Math.max(1, targetValue - 1))}
              disabled={targetValue <= 1}
              aria-label="目標値を減らす"
            >
              <PiMinusBold className="size-3.5" />
            </Button>
            <span className="text-foreground w-8 text-center text-sm font-bold tabular-nums">
              {targetValue}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => onTargetValueChange(targetValue + 1)}
              aria-label="目標値を増やす"
            >
              <PiPlusBold className="size-3.5" />
            </Button>
          </div>

          {/* pomo / 時間 切替 */}
          <div className="flex rounded-lg border">
            {(["pomo", "hours"] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => onTargetUnitChange(unit)}
                className={cn(
                  "min-h-[44px] px-3 text-xs font-medium transition-colors",
                  unit === "pomo" && "rounded-l-lg",
                  unit === "hours" && "rounded-r-lg",
                  targetUnit === unit
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {UNIT_LABELS[unit]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 採用/スキップボタン */}
      {!isDecided && (
        <div className="flex gap-2">
          <Button variant="default" size="sm" className="flex-1" onClick={onAdopt}>
            <PiCheckBold className="size-3.5" />
            採用
          </Button>
          <Button variant="outline" size="sm" className="flex-1" onClick={onSkip}>
            <PiXBold className="size-3.5" />
            スキップ
          </Button>
        </div>
      )}

      {/* 決定済み表示 */}
      {isDecided && (
        <div className="flex items-center gap-1.5">
          {adopted ? (
            <>
              <PiCheckBold className="text-primary size-3.5" />
              <span className="text-primary text-xs font-medium">
                採用 — {targetValue} {UNIT_LABELS[targetUnit]}
              </span>
            </>
          ) : (
            <>
              <PiXBold className="text-muted-foreground size-3.5" />
              <span className="text-muted-foreground text-xs font-medium">スキップ</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
