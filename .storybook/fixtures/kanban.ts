import type { KanbanTask } from "@features/tasks/types/kanban";

export const mockTask: KanbanTask = {
  id: "task-1",
  goalId: "goal-1",
  title: "デザインシステムを整える",
  description: "コンポーネントのスタイルを統一する",
  status: "todo",
  priority: "high",
  scheduledDate: "2026-04-30",
  scheduledStartTime: null,
  scheduledEndTime: null,
  estimatedPomodoros: 3,
  addedToTodayAt: null,
  completedAt: null,
  createdAt: "2026-04-01T00:00:00Z",
  updatedAt: "2026-04-01T00:00:00Z",
  goal: { id: "goal-1", name: "UI改善", color: "#6366f1" },
  pomodoroCount: 1,
  totalMinutes: 25,
};

export const mockTaskDone: KanbanTask = {
  id: "task-2",
  goalId: null,
  title: "要件定義を完了する",
  description: null,
  status: "done",
  priority: null,
  scheduledDate: "2026-04-29",
  scheduledStartTime: null,
  scheduledEndTime: null,
  estimatedPomodoros: 2,
  addedToTodayAt: null,
  completedAt: "2026-04-29T10:00:00Z",
  createdAt: "2026-04-01T00:00:00Z",
  updatedAt: "2026-04-29T10:00:00Z",
  goal: null,
  pomodoroCount: 2,
  totalMinutes: 50,
};

export const mockTaskNoGoal: KanbanTask = {
  id: "task-3",
  goalId: null,
  title: "ドキュメントを更新する",
  description: null,
  status: "todo",
  priority: null,
  scheduledDate: null,
  scheduledStartTime: null,
  scheduledEndTime: null,
  estimatedPomodoros: null,
  addedToTodayAt: null,
  completedAt: null,
  createdAt: "2026-04-01T00:00:00Z",
  updatedAt: "2026-04-01T00:00:00Z",
  goal: null,
  pomodoroCount: 0,
  totalMinutes: 0,
};

export const mockTasks: KanbanTask[] = [mockTask, mockTaskNoGoal];
