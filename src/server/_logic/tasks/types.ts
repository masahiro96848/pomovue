export type TaskStatus = "todo" | "done";
export type TaskPriority = "high";

export type CreateTaskInput = {
  title: string;
  description?: string;
  goalId?: string;
  priority?: TaskPriority;
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  estimatedPomodoros?: number;
};

// 値で更新 / null でクリア / undefined で据え置き。
export type UpdateTaskInput = {
  title?: string;
  description?: string | null;
  goalId?: string | null;
  priority?: TaskPriority | null;
  status?: TaskStatus;
  scheduledDate?: string | null;
  scheduledStartTime?: string | null;
  scheduledEndTime?: string | null;
  estimatedPomodoros?: number | null;
  addedToTodayAt?: string | null;
};
