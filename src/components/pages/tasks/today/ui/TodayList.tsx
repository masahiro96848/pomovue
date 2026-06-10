import { PiListChecksBold } from "react-icons/pi";

import { InboxTaskCard } from "./InboxPanel";

import type { CalendarTask } from "../../shared/types";

type Props = {
  tasks: CalendarTask[];
  onTaskClick: (task: CalendarTask) => void;
};

/**
 * 今日やることリスト（3 レーンの ②）。
 * scheduledDate === 今日 かつ時刻未確定のタスクを並べ、右の時間軸へドラッグして段取る起点にする。
 */
export const TodayList = ({ tasks, onTaskClick }: Props) => {
  return (
    <div className="border-border border-b px-4 py-3">
      <div className="mb-2 flex items-center gap-2">
        <PiListChecksBold className="text-muted-foreground size-4" />
        <h2 className="text-sm font-bold">今日やることリスト</h2>
        <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums">
          {tasks.length}
        </span>
      </div>
      {tasks.length === 0 ? (
        <p className="text-muted-foreground text-xs leading-relaxed">
          来週の計画で今日に置いたタスクがここに並びます。右の時間軸へドラッグして段取りましょう。
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {tasks.map((task) => (
            <div key={task.id} className="w-44">
              <InboxTaskCard task={task} idPrefix="today-list" onClick={onTaskClick} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
