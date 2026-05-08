import { SectionCard } from "./SectionCard";

import type { FocusLevelStat } from "../../types/review";

type FocusLevelSectionProps = {
  data: FocusLevelStat[];
};

const LEVEL_CONFIG = {
  high: { label: "高集中", stroke: "var(--color-primary)", bgClass: "text-primary" },
  medium: {
    label: "普通",
    stroke: "var(--color-primary)",
    opacity: 0.5,
    bgClass: "text-primary/60",
  },
  low: {
    label: "低集中",
    stroke: "var(--color-primary)",
    opacity: 0.25,
    bgClass: "text-primary/30",
  },
} as const;

const CIRCLE_SIZE = 80;
const STROKE_WIDTH = 8;
const RADIUS = (CIRCLE_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const CircleProgress = ({
  percentage,
  stroke,
  opacity,
}: {
  percentage: number;
  stroke: string;
  opacity?: number;
}) => {
  const offset = CIRCUMFERENCE - (percentage / 100) * CIRCUMFERENCE;

  return (
    <svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} className="shrink-0 -rotate-90">
      <circle
        cx={CIRCLE_SIZE / 2}
        cy={CIRCLE_SIZE / 2}
        r={RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE_WIDTH}
        className="text-muted"
      />
      <circle
        cx={CIRCLE_SIZE / 2}
        cy={CIRCLE_SIZE / 2}
        r={RADIUS}
        fill="none"
        stroke={stroke}
        strokeOpacity={opacity ?? 1}
        strokeWidth={STROKE_WIDTH}
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-500"
      />
    </svg>
  );
};

export const FocusLevelSection = ({ data }: FocusLevelSectionProps) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <SectionCard title="集中度の分布">
      {total === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-wrap justify-center gap-6 sm:gap-10">
          {data.map(({ level, count, percentage }) => {
            const config = LEVEL_CONFIG[level];
            return (
              <div key={level} className="flex flex-col items-center gap-2">
                <div className="relative">
                  <CircleProgress
                    percentage={percentage}
                    stroke={config.stroke}
                    {...("opacity" in config ? { opacity: config.opacity } : {})}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-foreground text-lg font-bold tabular-nums">
                      {percentage}%
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-foreground text-sm font-medium">{config.label}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">{count}回</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
};
