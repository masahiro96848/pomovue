import type { AppUser } from "@external/auth/session";

// 表示名を取得する（未認証は空文字、name が空なら「ゲスト」）。
export const getUserDisplayName = (user: AppUser | null): string => {
  if (!user) return "";
  return user.name.trim().length > 0 ? user.name : "ゲスト";
};

// 表示名のイニシャル（アバター用）。
export const getUserInitial = (user: AppUser | null): string => {
  const name = getUserDisplayName(user);
  return name.charAt(0).toUpperCase() || "U";
};
