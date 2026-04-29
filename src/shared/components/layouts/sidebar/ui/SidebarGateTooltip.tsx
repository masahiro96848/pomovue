"use client";

import { cn } from "@shared/lib/utils";

import type { FeatureKey } from "@constants/feature-gate";

const GATED_BODY_MESSAGES: Record<FeatureKey, string> = {
  goals: "ポモドーロとタスク完了を重ねると、ゴールで作業を整理できるようになります",
  reviews: "ポモドーロを重ねると、1週間の歩みを振り返れるようになります",
  insights: "ポモドーロを重ねると、あなたの集中パターンが見えてきます",
};

type SidebarGateTooltipProps = {
  tooltip: {
    href: string;
    gatedBy: FeatureKey;
    top: number;
    left: number;
    position: "right" | "bottom";
  };
  remainingFor: (key: FeatureKey) => string[];
  onHideTooltip: () => void;
  onCancelHideTooltip: () => void;
};

export const SidebarGateTooltip = ({
  tooltip,
  remainingFor,
  onHideTooltip,
  onCancelHideTooltip,
}: SidebarGateTooltipProps) => {
  return (
    <div
      className={cn(
        "fixed z-[100] w-56 rounded-xl bg-white px-3.5 py-2.5 text-xs leading-relaxed text-gray-500 shadow-lg ring-1 ring-gray-200",
        tooltip.position === "right" && "-translate-y-1/2",
      )}
      style={{ top: tooltip.top, left: tooltip.left }}
      onMouseEnter={onCancelHideTooltip}
      onMouseLeave={onHideTooltip}
    >
      {tooltip.position === "right" && (
        <>
          <div className="absolute top-1/2 right-full -translate-y-1/2 border-4 border-transparent border-r-gray-200" />
          <div className="absolute top-1/2 right-full mr-[-1px] -translate-y-1/2 border-4 border-transparent border-r-white" />
        </>
      )}
      {tooltip.position === "bottom" && (
        <>
          <div className="absolute bottom-full left-4 border-4 border-transparent border-b-gray-200" />
          <div className="absolute bottom-full left-4 mt-[-1px] border-4 border-transparent border-b-white" />
        </>
      )}
      <p>
        <span className="font-bold text-orange-500">
          {remainingFor(tooltip.gatedBy).join("と")}
        </span>
        {GATED_BODY_MESSAGES[tooltip.gatedBy]}
      </p>
    </div>
  );
};
