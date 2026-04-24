const API_V1 = "/api/v1";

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
} as const;
