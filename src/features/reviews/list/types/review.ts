export type WeeklyReview = {
  id: string;
  weekStartDate: string;
  weekEndDate: string;
  pomodoroCount: number;
  totalMinutes: number;
  prevPomodoroCount: number;
  prevTotalMinutes: number;
  createdAt: string;
  updatedAt: string;
};
