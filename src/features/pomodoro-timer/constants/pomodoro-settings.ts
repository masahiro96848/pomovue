const STORAGE_KEY = "pomovue:pomodoro-settings";

/** 固定値（現時点ではカスタマイズ不可） */
export const WORK_MINUTES = 25;
export const SHORT_BREAK_MINUTES = 5;

export type PomodoroSettings = {
  weeklyGoalPomodoros: number;
};

export const DEFAULT_SETTINGS: PomodoroSettings = {
  weeklyGoalPomodoros: 20,
};

export const loadPomodoroSettings = (): PomodoroSettings => {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(stored) as Partial<PomodoroSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const savePomodoroSettings = (settings: PomodoroSettings): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
};
