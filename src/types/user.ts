export type User = {
  id: number;
  email: string;
  name: string;
  timezone: string;
  createdAt: string | null;
};

export type UserApiResponse = {
  id: number;
  email: string;
  name: string;
  timezone: string;
  created_at?: string | null;
};

export function toUser(raw: UserApiResponse): User {
  return {
    id: raw.id,
    email: raw.email,
    name: raw.name,
    timezone: raw.timezone,
    createdAt: raw.created_at ?? null,
  };
}
