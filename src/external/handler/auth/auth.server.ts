import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { AppError } from "@lib/errors";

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

/**
 * 退会済みユーザーのメールアドレスかどうかをチェックする。
 * 退会済みの場合は true を返す。
 * セキュリティ上、呼び出し側で汎用的なエラーメッセージを返すこと（ユーザー列挙攻撃の防止）。
 */
export async function isDeletedEmail(email: string): Promise<boolean> {
  const deletedUser = await prisma.user.findFirst({
    where: { email, deletedAt: { not: null } },
    select: { id: true },
  });

  return !!deletedUser;
}

export async function signupUser(input: SignupRequestData) {
  if (await isDeletedEmail(input.email)) {
    throw new AppError("bad_request", "アカウントの作成に失敗しました");
  }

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
  if (await isDeletedEmail(input.email)) {
    throw new AppError("unauthorized", "メールアドレスまたはパスワードが正しくありません");
  }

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
