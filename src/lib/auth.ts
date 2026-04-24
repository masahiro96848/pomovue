import { prisma } from "@lib/prisma";
import { createClient } from "@lib/supabase/server";

import type { LoginFormData, SignupFormData } from "@schemas/auth";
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

/**
 * auth.users と public.users の両方にレコードを確保する。
 * 既に存在する場合は何もしない（upsert）。
 */
async function ensurePublicUser(id: string, email: string) {
  await prisma.user.upsert({
    where: { id },
    create: { id, email },
    update: {},
  });
}

export async function signupUser(input: SignupFormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
  });
  if (error) throw error;

  const user = data.user;
  if (user) {
    await ensurePublicUser(user.id, user.email ?? input.email);
  }

  return user;
}

export async function loginUser(input: LoginFormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error) throw error;

  const user = data.user;
  if (user) {
    await ensurePublicUser(user.id, user.email ?? input.email);
  }

  return user;
}

export async function logoutUser() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
