import { cn } from "@shared/lib/utils";

import type { WeekProgress } from "../shared/load";

type Props = {
  progress: WeekProgress;
};

const percent = (numerator: number, denominator: number): number =>
  denominator > 0 ? Math.round((numerator / denominator) * 100) : 0;

const Metric = ({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) => (
  <div className="flex flex-col">
    <span className="text-muted-foreground text-[11px] font-medium">{label}</span>
    <span className={cn("text-lg font-bold tabular-nums", accent && "text-primary")}>
      {value}
      {sub && <span className="text-muted-foreground ml-1 text-xs font-medium">{sub}</span>}
    </span>
  </div>
);

export const ProgressSummary = ({ progress }: Props) => {
  const { plannedCount, doneCount, plannedPomodoros, actualPomodoros, untouchedCount } = progress;

  return (
    <div className="border-border bg-card mx-4 mt-4 flex items-center gap-6 rounded-xl border px-5 py-3">
      <Metric
        label="計画タスクの消化"
        value={`${doneCount}/${plannedCount}`}
        sub={`${percent(doneCount, plannedCount)}%`}
        accent
      />
      <div className="bg-border h-8 w-px" />
      <Metric
        label="見積 pomo の消化"
        value={`${actualPomodoros}/${plannedPomodoros}`}
        sub={`${percent(actualPomodoros, plannedPomodoros)}%🍅`}
      />
      <div className="bg-border h-8 w-px" />
      <Metric label="手つかずの計画" value={`${untouchedCount}`} sub="件" />
    </div>
  );
};
