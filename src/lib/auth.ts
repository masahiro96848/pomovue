import type { User } from "@supabase/supabase-js";

/** user_metadata から表示名を取得する */
export function getUserDisplayName(user: User | null): string {
  if (!user) return "";
  const name = user.user_metadata?.name || user.user_metadata?.full_name;
  if (typeof name === "string" && name.length > 0) return name;
  return user.email ?? "";
}

/** 表示名のイニシャル（アバター用） */
export function getUserInitial(user: User | null): string {
  const name = getUserDisplayName(user);
  return name.charAt(0).toUpperCase() || "U";
}
