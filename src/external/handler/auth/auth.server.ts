import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import type { LoginFormData, SignupRequestData } from "@external/dto/auth/auth.dto";

/**
 * auth.users と public.users の両方にレコードを確保する。
 * 既に存在する場合は何もしない（upsert）。
 */
export async function ensurePublicUser(id: string, email: string) {
  await prisma.user.upsert({
    where: { id },
    create: { id, email },
    update: {},
  });
}

export async function signupUser(input: SignupRequestData) {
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
