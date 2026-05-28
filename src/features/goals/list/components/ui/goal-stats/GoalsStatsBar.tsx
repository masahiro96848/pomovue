"use client";

import { PiCheckCircleBold, PiPlayBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

type Props = {
  counts: { active: number; completed: number };
};

const STATS = [
  {
    key: "active" as const,
    label: "進行中",
    icon: PiPlayBold,
    gradient: "from-orange-50 to-white dark:from-primary/10 dark:to-card",
    iconBg: "bg-primary",
  },
  {
    key: "completed" as const,
    label: "完了",
    icon: PiCheckCircleBold,
    gradient: "from-emerald-50 to-white dark:from-emerald-500/10 dark:to-card",
    iconBg: "bg-emerald-500",
  },
];

export const GoalsStatsBar = ({ counts }: Props) => (
  <div className="hidden grid-cols-2 gap-3 sm:grid">
    {STATS.map(({ key, label, icon: Icon, gradient, iconBg }) => (
      <div
        key={key}
        className={cn(
          "flex flex-col gap-2 rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5 sm:py-5",
          gradient,
        )}
      >
        <div className="flex items-center gap-2">
          <div className={cn("flex size-9 items-center justify-center rounded-full", iconBg)}>
            <Icon className="size-5 text-white" />
          </div>
          <span className="text-muted-foreground text-xs font-semibold tracking-[0.14em] uppercase">
            {label}
          </span>
        </div>
        <span className="text-foreground text-2xl leading-none font-bold tabular-nums sm:text-[28px]">
          {counts[key]}
        </span>
      </div>
    ))}
  </div>
);
