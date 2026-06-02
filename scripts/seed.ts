// 新スタック（Turso + Drizzle + Better Auth）用のローカルシードスクリプト。
// 旧スタックの Supabase / Prisma には依存しない。
//   - ユーザー作成: Better Auth（email/password）をプロセス内で実行 → ログイン可能なアカウント
//   - データ投入  : Drizzle で直接 INSERT
// 実行: npm run seed（TURSO_DATABASE_URL 未指定なら http://127.0.0.1:8080）

import { createClient } from "@libsql/client";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";

import { account, session, user, verification } from "../src/external/auth/schema";
import { goals } from "../src/external/db/drizzle";

const url = process.env.TURSO_DATABASE_URL ?? "http://127.0.0.1:8080";

// 本番 / preview への誤実行を防止（db-reset.mjs と同じ判定）。
const isLocal =
  url.startsWith("http://127.0.0.1") ||
  url.startsWith("http://localhost") ||
  url.startsWith("file:") ||
  url.includes(":memory:");

if (!isLocal) {
  console.error(`seed はローカル DB 専用です。接続先=${url} はローカルではないため中止しました。`);
  process.exit(1);
}

const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const db = drizzle(client, { schema: { user, session, account, verification, goals } });

// パスワードのハッシュは scrypt + per-password salt で行われ、secret には依存しない。
// よってシード用の任意 secret で作成しても、wrangler dev 側からログイン検証できる。
const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET ?? "seed-only-secret",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:8787",
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: { enabled: true },
});

const PERSONA = {
  email: "test001@sample.com",
  password: "password1234",
  name: "パワーユーザー",
} as const;

const GOAL_SEED = [
  { name: "英語学習", description: "TOEIC 800点を目指す", color: "#3b82f6", status: "active" },
  { name: "簿記2級", description: "11月の試験で合格する", color: "#10b981", status: "active" },
  { name: "読書習慣", description: "毎月4冊読む", color: "#f59e0b", status: "completed" },
] satisfies { name: string; description: string; color: string; status: "active" | "completed" }[];

const findUserByEmail = async (email: string) => {
  const rows = await db.select().from(user).where(eq(user.email, email)).limit(1);
  return rows[0];
};

const main = async (): Promise<void> => {
  let persona = await findUserByEmail(PERSONA.email);

  if (!persona) {
    await auth.api.signUpEmail({
      body: { email: PERSONA.email, password: PERSONA.password, name: PERSONA.name },
    });
    persona = await findUserByEmail(PERSONA.email);
    console.log(`✅ ユーザー作成（ログイン可能）: ${PERSONA.email}`);
  } else {
    console.log(`ℹ️  ユーザー既存を再利用: ${PERSONA.email}`);
  }

  if (!persona) throw new Error("ユーザー作成に失敗しました");

  // 当該ユーザーの goals を一度クリアして冪等に再投入する。
  await db.delete(goals).where(eq(goals.userId, persona.id));
  await db.insert(goals).values(GOAL_SEED.map((g) => ({ ...g, userId: persona.id })));

  const inserted = await db.select().from(goals).where(eq(goals.userId, persona.id));
  console.log(`✅ goals を ${inserted.length} 件投入:`);
  for (const g of inserted) console.log(`   - ${g.name} (${g.status})`);

  console.log(`\nログイン: ${PERSONA.email} / ${PERSONA.password}`);
};

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
