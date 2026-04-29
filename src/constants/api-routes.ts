const API_V1 = "/api";

export const API_ROUTES = {
  auth: {
    signup: `${API_V1}/auth/signup`,
    login: `${API_V1}/auth/login`,
    logout: `${API_V1}/auth/logout`,
  },
  settings: {
    profile: `${API_V1}/settings/profile`,
    password: `${API_V1}/settings/password`,
    account: `${API_V1}/settings/account`,
  },
  goals: {
    list: `${API_V1}/goals`,
    detail: (id: string) => `${API_V1}/goals/${id}`,
  },
  milestones: {
    list: `${API_V1}/milestones`,
    detail: (id: string) => `${API_V1}/milestones/${id}`,
  },
  tasks: {
    list: `${API_V1}/tasks`,
    detail: (id: string) => `${API_V1}/tasks/${id}`,
  },
  timeEntries: {
    list: `${API_V1}/time-entries`,
  },
  dashboard: {
    tasks: `${API_V1}/dashboard/tasks`,
  },
  weeklyReviews: {
    list: `${API_V1}/weekly-reviews`,
    detail: (id: string) => `${API_V1}/weekly-reviews/${id}`,
    stats: (id: string) => `${API_V1}/weekly-reviews/${id}/stats`,
    readiness: `${API_V1}/weekly-reviews/readiness`,
  },
  insights: {
    root: `${API_V1}/insights`,
    streak: `${API_V1}/insights/streak`,
  },
  featureGate: `${API_V1}/feature-gate`,
} as const;
