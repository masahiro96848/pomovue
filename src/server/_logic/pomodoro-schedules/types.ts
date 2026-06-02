export type CreatePomodoroScheduleInput = {
  taskId: string;
  notifyAt: string; // 通知時刻（ISO 日時）
  sessionStart: string; // セッション開始時刻（ISO 日時）
  fcmTokenId?: string | null;
};
