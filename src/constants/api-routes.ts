const API_V1 = "/api";

export const API_ROUTES = {
  auth: {
    signup: `${API_V1}/auth/signup`,
    login: `${API_V1}/auth/login`,
    logout: `${API_V1}/auth/logout`,
    callback: `${API_V1}/auth/callback`,
  },
  settings: {
    profile: `${API_V1}/settings/profile`,
    password: `${API_V1}/settings/password`,
    account: `${API_V1}/settings/account`,
    weeklyGoal: `${API_V1}/settings/weekly-goal`,
  },
  goals: {
    list: `${API_V1}/goals`,
    detail: (id: string) => `${API_V1}/goals/${id}`,
    stats: (id: string) => `${API_V1}/goals/${id}/stats`,
    tree: `${API_V1}/goals/tree`,
  },
  tasks: {
    list: `${API_V1}/tasks`,
    detail: (id: string) => `${API_V1}/tasks/${id}`,
    history: (id: string) => `${API_V1}/tasks/${id}/history`,
    kanban: `${API_V1}/tasks/kanban`,
  },
  timeEntries: {
    list: `${API_V1}/time-entries`,
    detail: (id: string) => `${API_V1}/time-entries/${id}`,
  },
  weeklyReviews: {
    root: `${API_V1}/weekly-reviews`,
  },
  insights: {
    root: `${API_V1}/insights`,
    streak: `${API_V1}/insights/streak`,
  },
  pushSubscriptions: {
    root: `${API_V1}/push-subscriptions`,
  },
  pomodoroSchedules: {
    root: `${API_V1}/pomodoro-schedules`,
  },
  onboarding: {
    complete: `${API_V1}/onboarding/complete`,
  },
} as const;
