import { useMemo, useState } from "react";
import { PiWarningCircleBold } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { toDateString } from "@shared/lib/date";

import { buildGoalsById, mapTaskToCalendarTask } from "../shared/lib/map-task";

import { useGetGoals } from "./hooks/useGetGoals";
import { useGetMonthTasks } from "./hooks/useGetMonthTasks";
import { CalendarPresenter } from "./presenter";
import { addMonths, buildMonthGrid, getMonthAnchor } from "./shared/month-grid";

import type { CalendarTask } from "../shared/types";
import type { CalendarDrawerState } from "./ui/CalendarDetailDrawer";

export const CalendarPage = () => {
  const todayStr = useMemo<string>(() => toDateString(new Date()), []);
  const [monthAnchor, setMonthAnchor] = useState<string>(() => getMonthAnchor(new Date()));

  const gridDates = useMemo<string[]>(() => buildMonthGrid(monthAnchor), [monthAnchor]);
  const range = useMemo<{ from: string; to: string }>(
    () => ({ from: gridDates[0] ?? monthAnchor, to: gridDates[41] ?? monthAnchor }),
    [gridDates, monthAnchor],
  );

  const tasksQuery = useGetMonthTasks(range);
  const goalsQuery = useGetGoals();

  const goalsById = useMemo(() => buildGoalsById(goalsQuery.data ?? []), [goalsQuery.data]);

  // 予定日（scheduledDate）を持つタスクのみ日別に振り分ける。
  // カレンダー API はインボックス（予定日なし）も返すため、ここで除外する（閲覧専用）。
  const tasksByDate = useMemo<Record<string, CalendarTask[]>>(() => {
    const byDate: Record<string, CalendarTask[]> = {};
    for (const raw of tasksQuery.data ?? []) {
      const task = mapTaskToCalendarTask(raw, goalsById);
      const date = task.scheduledDate?.slice(0, 10);
      if (!date) continue;
      (byDate[date] ??= []).push(task);
    }
    return byDate;
  }, [tasksQuery.data, goalsById]);

  const handlePrev = (): void => setMonthAnchor((prev) => addMonths(prev, -1));
  const handleNext = (): void => setMonthAnchor((prev) => addMonths(prev, 1));

  // 詳細ドロワー（日リスト ⇄ タスク詳細）。閲覧専用のため state は表示対象のみ
  const [drawerState, setDrawerState] = useState<CalendarDrawerState>(null);
  const handleOpenTask = (task: CalendarTask, fromDateStr: string | null): void =>
    setDrawerState({ kind: "task", task, fromDateStr });
  const handleOpenDay = (dateStr: string): void => setDrawerState({ kind: "day", dateStr });
  const handleCloseDrawer = (): void => setDrawerState(null);

  if (tasksQuery.isPending) return <PageLoading />;
  if (tasksQuery.isError) {
    return (
      <EmptyState
        icon={<PiWarningCircleBold className="text-destructive size-6" />}
        title="カレンダーを読み込めませんでした"
        description="時間をおいて再度お試しください。"
        action={{ label: "再読み込み", onClick: () => tasksQuery.refetch() }}
      />
    );
  }

  return (
    <CalendarPresenter
      monthAnchor={monthAnchor}
      gridDates={gridDates}
      tasksByDate={tasksByDate}
      todayStr={todayStr}
      onPrev={handlePrev}
      onNext={handleNext}
      drawerState={drawerState}
      onOpenTask={handleOpenTask}
      onOpenDay={handleOpenDay}
      onCloseDrawer={handleCloseDrawer}
    />
  );
};
