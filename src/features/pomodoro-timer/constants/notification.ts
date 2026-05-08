export const NOTIFICATION_TYPE = {
  WORKING_COMPLETE: "working_complete",
  BREAK_COMPLETE: "break_complete",
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export const NOTIFICATION_CONFIG: Record<NotificationType, { title: string; body: string }> = {
  [NOTIFICATION_TYPE.WORKING_COMPLETE]: {
    title: "ポモドーロ完了！",
    body: "お疲れさまでした。集中度を記録しましょう。",
  },
  [NOTIFICATION_TYPE.BREAK_COMPLETE]: {
    title: "休憩終了！",
    body: "次のポモドーロを始めましょう。",
  },
};
