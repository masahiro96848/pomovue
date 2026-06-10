import { PiCheckCircleBold, PiTimerBold, PiTrayBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { WeekProgress } from "../shared/load";

type Props = {
  progress: WeekProgress;
};

const percent = (numerator: number, denominator: number): number =>
  denominator > 0 ? Math.round((numerator / denominator) * 100) : 0;

type MetricProps = {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  description: string;
  value: string;
  sub?: string;
  barPercent?: number;
};

const Metric = ({ icon, iconBg, label, description, value, sub, barPercent }: MetricProps) => (
  <div className="flex items-center gap-3">
    <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", iconBg)}>
      {icon}
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-foreground text-xs font-bold">{label}</span>
      <span className="text-foreground text-lg leading-tight font-bold tabular-nums">
        {value}
        {sub && <span className="text-muted-foreground ml-1 text-xs font-semibold">{sub}</span>}
      </span>
      {barPercent !== undefined && (
        <div className="bg-muted mt-0.5 h-1.5 w-full max-w-[140px] overflow-hidden rounded-full">
          <div
            className="bg-primary h-full rounded-full transition-all"
            style={{ width: `${Math.min(barPercent, 100)}%` }}
          />
        </div>
      )}
      <span className="text-muted-foreground text-[10px] leading-tight">{description}</span>
    </div>
  </div>
);

export const ProgressSummary = ({ progress }: Props) => {
  const { plannedCount, doneCount, plannedPomodoros, actualPomodoros, untouchedCount } = progress;
  const pomodoroPercent = percent(actualPomodoros, plannedPomodoros);

  return (
    <div className="border-border bg-card mx-4 mt-4 grid grid-cols-1 gap-4 rounded-xl border px-5 py-4 sm:grid-cols-3">
      <Metric
        icon={<PiCheckCircleBold className="size-4 text-white" />}
        iconBg="bg-emerald-500"
        label="タスクの完了"
        description="完了チェックを付けたタスクの数（ポモの消化量とは別）"
        value={`${doneCount}/${plannedCount}`}
        sub={`${percent(doneCount, plannedCount)}%`}
      />
      <Metric
        icon={<PiTimerBold className="size-4 text-white" />}
        iconBg="bg-orange-500"
        label="ポモドーロの達成"
        description="実行したポモ / 計画の見積（100% 超 = 見積以上に集中）"
        value={`${actualPomodoros}/${plannedPomodoros}`}
        sub={`${pomodoroPercent}%`}
        barPercent={pomodoroPercent}
      />
      <Metric
        icon={<PiTrayBold className="size-4 text-white" />}
        iconBg="bg-amber-500"
        label="手つかずのタスク"
        description="まだ 1 ポモも着手していない計画"
        value={String(untouchedCount)}
        sub="件"
      />
    </div>
  );
};
