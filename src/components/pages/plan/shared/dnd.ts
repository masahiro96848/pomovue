// 計画ボードの D&D で受け渡すデータ型。
// タスク（チップ / 日内カード）をドラッグし、日カラム or 供給レールにドロップする。

export type PlanTaskDragData = {
  kind: "plan-task";
  taskId: string;
  // 現在の scheduledDate（"YYYY-MM-DD"）。null = 未計画。移動元判定に使う。
  fromDate: string | null;
};

export type PlanDayDropData = {
  kind: "plan-day";
  dateStr: string;
};

export type PlanUnscheduleDropData = {
  kind: "plan-unschedule";
};
