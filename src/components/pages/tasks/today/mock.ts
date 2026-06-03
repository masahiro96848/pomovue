import type { CalendarTask, TaskGoal } from "../shared/types";

const GOAL_WORK: TaskGoal = { id: "goal-work", name: "仕事", color: "#3b82f6" };
const GOAL_STUDY: TaskGoal = { id: "goal-study", name: "学習", color: "#a855f7" };
const GOAL_HEALTH: TaskGoal = { id: "goal-health", name: "健康", color: "#22c55e" };

/** Phase 3 用のモックゴール一覧（作成/編集の選択肢。API 接続時に置き換え） */
export const MOCK_GOALS: TaskGoal[] = [GOAL_WORK, GOAL_STUDY, GOAL_HEALTH];

const at = (dateStr: string, hourMinute: string): string => `${dateStr}T${hourMinute}:00`;

/** Phase 1 用のモックスケジュール（API 接続時に削除） */
export const buildMockScheduledTasks = (dateStr: string): CalendarTask[] => [
  {
    id: "task-1",
    title: "朝のストレッチ",
    description: null,
    status: "done",
    priority: null,
    goalId: GOAL_HEALTH.id,
    scheduledDate: dateStr,
    scheduledStartTime: at(dateStr, "07:00"),
    scheduledEndTime: at(dateStr, "07:30"),
    estimatedPomodoros: 1,
    addedToTodayAt: at(dateStr, "06:50"),
    goal: GOAL_HEALTH,
    pomodoroCount: 1,
    totalMinutes: 25,
  },
  {
    id: "task-2",
    title: "設計レビュー対応",
    description: "PR コメントの反映",
    status: "todo",
    priority: "high",
    goalId: GOAL_WORK.id,
    scheduledDate: dateStr,
    scheduledStartTime: at(dateStr, "09:00"),
    scheduledEndTime: at(dateStr, "10:30"),
    estimatedPomodoros: 3,
    addedToTodayAt: at(dateStr, "08:40"),
    goal: GOAL_WORK,
    pomodoroCount: 1,
    totalMinutes: 25,
  },
  {
    id: "task-3",
    title: "ミーティング",
    description: null,
    status: "todo",
    priority: null,
    goalId: GOAL_WORK.id,
    scheduledDate: dateStr,
    scheduledStartTime: at(dateStr, "10:00"),
    scheduledEndTime: at(dateStr, "11:00"),
    estimatedPomodoros: null,
    addedToTodayAt: at(dateStr, "08:40"),
    goal: GOAL_WORK,
    pomodoroCount: 0,
    totalMinutes: 0,
  },
  {
    id: "task-4",
    title: "TypeScript 型パズル",
    description: null,
    status: "todo",
    priority: null,
    goalId: GOAL_STUDY.id,
    scheduledDate: dateStr,
    scheduledStartTime: at(dateStr, "13:30"),
    scheduledEndTime: at(dateStr, "15:00"),
    estimatedPomodoros: 2,
    addedToTodayAt: at(dateStr, "13:10"),
    goal: GOAL_STUDY,
    pomodoroCount: 0,
    totalMinutes: 0,
  },
  {
    id: "task-5",
    title: "メール返信",
    description: null,
    status: "todo",
    priority: null,
    goalId: null,
    scheduledDate: dateStr,
    scheduledStartTime: at(dateStr, "16:00"),
    scheduledEndTime: at(dateStr, "16:30"),
    estimatedPomodoros: 1,
    addedToTodayAt: at(dateStr, "15:50"),
    goal: null,
    pomodoroCount: 0,
    totalMinutes: 0,
  },
];
