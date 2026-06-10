import { useMemo, useState } from "react";
import { PiDeviceMobileBold, PiWarningCircleBold } from "react-icons/pi";
import { toast } from "sonner";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { toDateString } from "@shared/lib/date";

import { useGetBacklog } from "./hooks/useGetBacklog";
import { useGetGoals } from "./hooks/useGetGoals";
import { useGetLeftovers } from "./hooks/useGetLeftovers";
import { useGetWeekTasks } from "./hooks/useGetWeekTasks";
import { usePlanDnd } from "./hooks/usePlanDnd";
import { useUpdateTask } from "./hooks/useUpdateTask";
import { WeeklyPlannerPresenter } from "./presenter";
import { getWeekDates } from "./shared/capacity";
import { addDaysToDateString, formatShortDayLabel, getWeekRange } from "./shared/date";
import { computeWeekProgress } from "./shared/load";
import { buildGoalsById, mapToPlanTask } from "./shared/task";

import type { PlanGoal, PlanTask } from "./shared/task";

export const PlanPage = () => {
  const todayStr = useMemo<string>(() => toDateString(new Date()), []);
  const thisMonday = useMemo<string>(() => getWeekRange(new Date()).weekStart, []);
  const nextMonday = useMemo<string>(() => addDaysToDateString(thisMonday, 7), [thisMonday]);

  // 既定の対象週は「来週」。前後ナビで移動するが thisMonday より前へは戻さない。
  const [anchorMonday, setAnchorMonday] = useState<string>(nextMonday);

  const weekDates = useMemo<string[]>(() => getWeekDates(anchorMonday), [anchorMonday]);
  const range = useMemo<{ from: string; to: string }>(
    () => ({ from: weekDates[0] ?? anchorMonday, to: weekDates[6] ?? anchorMonday }),
    [weekDates, anchorMonday],
  );

  const goalsQuery = useGetGoals();
  const leftoversQuery = useGetLeftovers(todayStr);
  const backlogQuery = useGetBacklog();
  const weekQuery = useGetWeekTasks(range);
  const updateTask = useUpdateTask();

  const goalsById = useMemo(() => buildGoalsById(goalsQuery.data ?? []), [goalsQuery.data]);
  const goals = useMemo<PlanGoal[]>(() => Object.values(goalsById), [goalsById]);

  const leftovers = useMemo<PlanTask[]>(
    () => (leftoversQuery.data ?? []).map((task) => mapToPlanTask(task, goalsById)),
    [leftoversQuery.data, goalsById],
  );
  const backlog = useMemo<PlanTask[]>(
    () => (backlogQuery.data ?? []).map((task) => mapToPlanTask(task, goalsById)),
    [backlogQuery.data, goalsById],
  );

  // 週グリッドには「対象週に scheduledDate を持つ」タスクを日別に並べる
  // （カレンダー API はインボックスも返すため、ここで週内のものだけに絞る）。
  // 時刻ブロック済み（scheduledStartTime あり）も負荷・進捗の集計に含めるため残し、
  // カード側でドラッグ不可にして誤ドラッグで時刻が剥がれる事故を防ぐ。
  const { tasksByDate, weekTasks } = useMemo(() => {
    const weekDateSet = new Set(weekDates);
    const byDate: Record<string, PlanTask[]> = {};
    const inWeek: PlanTask[] = [];
    for (const raw of weekQuery.data ?? []) {
      const task = mapToPlanTask(raw, goalsById);
      const date = task.scheduledDate?.slice(0, 10);
      if (!date || !weekDateSet.has(date)) continue;
      (byDate[date] ??= []).push(task);
      inWeek.push(task);
    }
    return { tasksByDate: byDate, weekTasks: inWeek };
  }, [weekQuery.data, goalsById, weekDates]);

  const progress = useMemo(() => computeWeekProgress(weekTasks), [weekTasks]);

  const weekLabel = useMemo<string>(() => {
    if (anchorMonday === thisMonday) return "今週";
    if (anchorMonday === nextMonday) return "来週";
    return "";
  }, [anchorMonday, thisMonday, nextMonday]);

  const rangeLabel = useMemo<string>(() => {
    const first = weekDates[0];
    const last = weekDates[6];
    if (!first || !last) return "";
    return `${formatShortDayLabel(first)} – ${formatShortDayLabel(last)}`;
  }, [weekDates]);

  const canGoPrev = anchorMonday > thisMonday;
  const handlePrev = (): void => {
    if (!canGoPrev) return;
    setAnchorMonday((prev) => addDaysToDateString(prev, -7));
  };
  const handleNext = (): void => setAnchorMonday((prev) => addDaysToDateString(prev, 7));

  const handleAssignDate = (taskId: string, dateStr: string): void => {
    updateTask.mutate(
      {
        id: taskId,
        input: { scheduledDate: dateStr, scheduledStartTime: null, scheduledEndTime: null },
      },
      { onError: () => toast.error("タスクの更新に失敗しました") },
    );
  };
  const handleUnschedule = (taskId: string): void => {
    updateTask.mutate(
      {
        id: taskId,
        input: { scheduledDate: null, scheduledStartTime: null, scheduledEndTime: null },
      },
      { onError: () => toast.error("タスクの更新に失敗しました") },
    );
  };

  const { sensors, handleDragEnd } = usePlanDnd({
    onAssignDate: handleAssignDate,
    onUnschedule: handleUnschedule,
  });

  if (goalsQuery.isPending || weekQuery.isPending) return <PageLoading />;
  if (weekQuery.isError) {
    return (
      <EmptyState
        icon={<PiWarningCircleBold className="text-destructive size-6" />}
        title="計画を読み込めませんでした"
        description="時間をおいて再度お試しください。"
        action={{ label: "再読み込み", onClick: () => weekQuery.refetch() }}
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col px-3 py-3 sm:px-6 sm:py-4">
      <div className="pb-3">
        <h1 className="text-lg font-bold">来週の計画</h1>
        <p className="text-muted-foreground text-sm">
          やり残しとゴールから、各日にタスクを割り当てましょう（時刻は Today で決めます）。
        </p>
      </div>

      {/* 計画ボードは広い画面前提のため、モバイルでは提供しない（案内のみ表示） */}
      <div className="flex flex-1 items-start justify-center pt-6 md:hidden">
        <EmptyState
          icon={<PiDeviceMobileBold className="text-muted-foreground size-6" />}
          title="計画は PC でどうぞ"
          description="週の計画ボードは広い画面に最適化しています。スマホでは Today とカレンダーで今日の実行に集中しましょう。"
        />
      </div>

      <div className="hidden min-h-0 flex-1 flex-col md:flex">
        <WeeklyPlannerPresenter
          sensors={sensors}
          onDragEnd={handleDragEnd}
          leftovers={leftovers}
          backlog={backlog}
          goals={goals}
          weekDates={weekDates}
          tasksByDate={tasksByDate}
          todayStr={todayStr}
          weekLabel={weekLabel}
          rangeLabel={rangeLabel}
          canGoPrev={canGoPrev}
          onPrev={handlePrev}
          onNext={handleNext}
          progress={progress}
        />
      </div>
    </div>
  );
};
