import type { KanbanTask } from "@features/tasks/types/kanban";

export type PlacedTask = {
  task: KanbanTask;
  col: number;
  cols: number;
};

const getStartMs = (task: KanbanTask): number =>
  task.scheduledStartTime ? new Date(task.scheduledStartTime).getTime() : 0;

const getEndMs = (task: KanbanTask): number =>
  task.scheduledEndTime ? new Date(task.scheduledEndTime).getTime() : getStartMs(task);

/**
 * 時間が重なるタスクに横並び用の列を割り当てる（Google カレンダー方式）。
 *
 * - タスクを開始時刻でソート
 * - 「現在重なり合っているタスク群」をグループ化し、各タスクに空いている列を割り当てる
 * - グループの最大列数を、そのグループ全タスクの cols として返す
 */
export const assignTaskColumns = (tasks: KanbanTask[]): PlacedTask[] => {
  const sorted = [...tasks].sort((a, b) => getStartMs(a) - getStartMs(b));
  const placed: PlacedTask[] = [];

  let groupStart = 0;
  let groupMaxEnd = 0;
  let groupCols: number[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const task = sorted[i];
    if (!task) continue;

    const startMs = getStartMs(task);
    const endMs = getEndMs(task);

    if (startMs >= groupMaxEnd && i > 0) {
      const cols = groupCols.length;
      for (let j = groupStart; j < i; j++) {
        const item = placed[j];
        if (item) item.cols = cols;
      }
      groupStart = i;
      groupCols = [];
      groupMaxEnd = 0;
    }

    let col = groupCols.findIndex((endOfCol) => endOfCol <= startMs);
    if (col === -1) col = groupCols.length;
    groupCols[col] = endMs;

    placed.push({ task, col, cols: 0 });
    groupMaxEnd = Math.max(groupMaxEnd, endMs);
  }

  const finalCols = groupCols.length;
  for (let j = groupStart; j < sorted.length; j++) {
    const item = placed[j];
    if (item) item.cols = finalCols;
  }

  return placed;
};
