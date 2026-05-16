import { prisma, supabaseAdmin } from "./client";

import type { PersonaDef } from "./types";

/** Supabase Auth にユーザーを作成（既存なら取得）し、users テーブルも確保 */
export async function ensureUser(persona: PersonaDef): Promise<string> {
  // Auth ユーザーの検索 or 作成
  const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
  const found = existing?.users.find((u: { email?: string }) => u.email === persona.email);

  let authUserId: string;

  if (found) {
    console.warn(`   [${persona.label}] Auth ユーザー既存: ${found.id}`);
    authUserId = found.id;
  } else {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: persona.email,
      password: persona.password,
      email_confirm: true,
    });
    if (error) throw new Error(`Auth ユーザー作成失敗: ${error.message}`);
    console.warn(`   [${persona.label}] Auth ユーザー作成: ${data.user.id}`);
    authUserId = data.user.id;
  }

  // users テーブルを確保（Auth トリガーで自動作成されるが、念のため）
  await prisma.user.upsert({
    where: { id: authUserId },
    update: {},
    create: {
      id: authUserId,
      email: persona.email,
      name: persona.name,
      timezone: "Asia/Tokyo",
    },
  });

  return authUserId;
}

/** 指定ユーザーの全データを削除（外部キー依存順: 子 → 親） */
export async function cleanup(userId: string): Promise<void> {
  await prisma.pomodoroSchedule.deleteMany({ where: { userId } });
  await prisma.fcmToken.deleteMany({ where: { userId } });
  await prisma.timeEntry.deleteMany({ where: { userId } });
  await prisma.weeklyReview.deleteMany({ where: { userId } });
  await prisma.task.deleteMany({ where: { userId } });
  await prisma.milestone.deleteMany({ where: { userId } });
  await prisma.goal.deleteMany({ where: { userId } });
}
