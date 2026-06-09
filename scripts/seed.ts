// 新スタック（Turso + Drizzle + Better Auth）用のローカルシードスクリプト。
// 旧スタックの Supabase / Prisma には依存しない。
//   - ユーザー作成: Better Auth（email/password）をプロセス内で実行 → ログイン可能なアカウント
//   - データ投入  : Drizzle で直接 INSERT（goals / tasks / time_entries）
// 実行: npm run seed（TURSO_DATABASE_URL 未指定なら http://127.0.0.1:8080）

import { createClient } from "@libsql/client";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { uuidv7 } from "uuidv7";

import { account, session, user, verification } from "../src/external/auth/schema";
import { goals, tasks, timeEntries } from "../src/external/db/drizzle";
import { addDaysUTC, getSundayUTC, toDateString } from "../src/shared/lib/date";

import type { NewTask, NewTimeEntry } from "../src/external/db/drizzle";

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
const db = drizzle(client, {
  schema: { user, session, account, verification, goals, tasks, timeEntries },
});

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

// タスクの予定（Today カレンダーにブロック表示するための時間枠）。
//   dayOffset: 0=今日 / 1=明日 / 2=明後日（ローカル日付基準）。startHM/endHM はローカル "HH:MM"。
//   null は未予定（インボックス。status=todo のみカレンダーのインボックス欄に表示）。
type TaskSchedule = { dayOffset: number; startHM: string; endHM: string } | null;

// タスク（goalName で goals と紐付け。null は「未分類」として集計される）。
// status 既定は "todo"。schedule を持つものは scheduledDate/scheduledStartTime/scheduledEndTime を設定する。
const TASK_SEED = [
  // 今日の予定 — デフォルトの Today ビューにブロック表示される
  {
    title: "英単語 Anki",
    goalName: "英語学習",
    estimatedPomodoros: 2,
    status: "done",
    schedule: { dayOffset: 0, startHM: "08:00", endHM: "08:30" },
  },
  {
    title: "リスニング (TED)",
    goalName: "英語学習",
    estimatedPomodoros: 2,
    schedule: { dayOffset: 0, startHM: "10:00", endHM: "11:00" },
  },
  {
    title: "仕訳 練習",
    goalName: "簿記2級",
    estimatedPomodoros: 3,
    schedule: { dayOffset: 0, startHM: "13:00", endHM: "14:30" },
  },
  // 明日・明後日の予定 — 3 日ビューで確認できる
  {
    title: "過去問 演習",
    goalName: "簿記2級",
    estimatedPomodoros: 2,
    schedule: { dayOffset: 1, startHM: "09:00", endHM: "10:00" },
  },
  {
    title: "文法 演習",
    goalName: "英語学習",
    estimatedPomodoros: 1,
    schedule: { dayOffset: 2, startHM: "14:00", endHM: "14:30" },
  },
  // 未予定（インボックス）— カレンダーへドラッグして予定化できる
  { title: "技術書を読む", goalName: "読書習慣", estimatedPomodoros: 2, schedule: null },
  { title: "雑務・メール整理", goalName: null, estimatedPomodoros: 1, schedule: null },
] satisfies {
  title: string;
  goalName: string | null;
  estimatedPomodoros: number;
  status?: "todo" | "done";
  schedule: TaskSchedule;
}[];

type FocusLevel = "high" | "medium" | "low";
type InterruptionReason = "external" | "self" | "meeting" | "other";

// 1 ポモドーロ分の予定。dow=曜日(0=日..6=土) / h=UTC時刻 / task=タスクタイトル。
// 時間帯別は JST(UTC+9) で判定されるため UTC 時刻で時間帯を散らす:
//   UTC 0→朝 / UTC 4→昼 / UTC 10→夜 / UTC 16→深夜（いずれも UTC 日付は同日）。
type Session = {
  dow: number;
  h: number;
  task: string;
  focus: FocusLevel;
  ok?: boolean; // 完了か（既定 true）。false の場合は中断ポモドーロ
  reason?: InterruptionReason; // ok=false のときの中断理由
};

// weekStarts[0] が「直前の完結週（既定表示）」、後ろほど過去。直近ほど件数を増やし
// 先週比バッジ・連続稼働・時間帯/集中度の分布が一通り埋まるようにしている。
const WEEK_PLANS: Session[][] = [
  // 週0: 既定表示週（最も充実）。月〜土アクティブ → 最長連続 6 日
  [
    { dow: 1, h: 0, task: "英単語 Anki", focus: "high" },
    { dow: 1, h: 4, task: "文法 演習", focus: "high" },
    { dow: 2, h: 4, task: "仕訳 練習", focus: "medium" },
    { dow: 2, h: 10, task: "過去問 演習", focus: "high" },
    { dow: 3, h: 0, task: "リスニング (TED)", focus: "high" },
    { dow: 3, h: 4, task: "英単語 Anki", focus: "medium" },
    { dow: 3, h: 10, task: "仕訳 練習", focus: "low" },
    { dow: 4, h: 4, task: "過去問 演習", focus: "high" },
    { dow: 4, h: 10, task: "過去問 演習", focus: "medium", ok: false, reason: "meeting" },
    { dow: 5, h: 0, task: "英単語 Anki", focus: "high" },
    { dow: 5, h: 10, task: "雑務・メール整理", focus: "medium" },
    { dow: 6, h: 4, task: "技術書を読む", focus: "medium" },
    { dow: 6, h: 16, task: "技術書を読む", focus: "low", ok: false, reason: "self" },
  ],
  // 週1: 前週（先週比の基準）。月〜金アクティブ
  [
    { dow: 1, h: 0, task: "英単語 Anki", focus: "high" },
    { dow: 1, h: 4, task: "仕訳 練習", focus: "medium" },
    { dow: 2, h: 4, task: "文法 演習", focus: "high" },
    { dow: 3, h: 0, task: "リスニング (TED)", focus: "medium" },
    { dow: 3, h: 10, task: "過去問 演習", focus: "high" },
    { dow: 4, h: 4, task: "英単語 Anki", focus: "low" },
    { dow: 4, h: 10, task: "仕訳 練習", focus: "medium", ok: false, reason: "external" },
    { dow: 5, h: 0, task: "英単語 Anki", focus: "high" },
  ],
  // 週2
  [
    { dow: 2, h: 4, task: "仕訳 練習", focus: "medium" },
    { dow: 2, h: 10, task: "過去問 演習", focus: "high" },
    { dow: 3, h: 0, task: "英単語 Anki", focus: "high" },
    { dow: 4, h: 4, task: "文法 演習", focus: "medium" },
    { dow: 4, h: 10, task: "リスニング (TED)", focus: "low" },
    { dow: 6, h: 4, task: "技術書を読む", focus: "medium" },
  ],
  // 週3: 最古
  [
    { dow: 1, h: 0, task: "英単語 Anki", focus: "medium" },
    { dow: 3, h: 4, task: "仕訳 練習", focus: "high" },
    { dow: 3, h: 10, task: "過去問 演習", focus: "medium" },
    { dow: 5, h: 0, task: "英単語 Anki", focus: "high" },
  ],
];

const POMODORO_MINUTES = 25;

const findUserByEmail = async (email: string) => {
  const rows = await db.select().from(user).where(eq(user.email, email)).limit(1);
  return rows[0];
};

// dow(0=日..6=土) と UTC 時刻から、週開始日(Sunday UTC)基準の startedAt を作る。
const sessionStartedAt = (weekStart: Date, dow: number, utcHour: number): Date => {
  const d = addDaysUTC(weekStart, dow);
  d.setUTCHours(utcHour, 0, 0, 0);
  return d;
};

// 今日（ローカル）から dayOffset 日後のローカル日付文字列 "YYYY-MM-DD" を返す。
// カレンダー側は new Date().getFullYear/Month/Date（ローカル）で「今日」を判定するため UTC ではなくローカルで揃える。
const localDateString = (base: Date, dayOffset: number): string => {
  const d = new Date(base);
  d.setDate(d.getDate() + dayOffset);
  return toDateString(d);
};

// "YYYY-MM-DD" + ローカル "HH:MM" → 絶対時刻 Date。client の buildLocalIso と同じ解釈（オフセット無し文字列＝ローカル）。
const localTimestamp = (dateStr: string, hourMinute: string): Date =>
  new Date(`${dateStr}T${hourMinute}:00`);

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
  const userId = persona.id;

  // 冪等化のため子→親の順でクリアしてから再投入する。
  await db.delete(timeEntries).where(eq(timeEntries.userId, userId));
  await db.delete(tasks).where(eq(tasks.userId, userId));
  await db.delete(goals).where(eq(goals.userId, userId));

  // goals
  const goalRows = GOAL_SEED.map((g) => ({ ...g, id: uuidv7(), userId }));
  await db.insert(goals).values(goalRows);
  const goalIdByName = new Map(goalRows.map((g) => [g.name, g.id]));
  console.log(`✅ goals を ${goalRows.length} 件投入`);

  // tasks
  const today = new Date();
  const taskRows: NewTask[] = TASK_SEED.map((t) => {
    const status = t.status ?? "todo";
    const scheduledDate = t.schedule ? localDateString(today, t.schedule.dayOffset) : null;
    return {
      id: uuidv7(),
      userId,
      goalId: t.goalName ? (goalIdByName.get(t.goalName) ?? null) : null,
      title: t.title,
      estimatedPomodoros: t.estimatedPomodoros,
      status,
      scheduledDate,
      scheduledStartTime:
        t.schedule && scheduledDate ? localTimestamp(scheduledDate, t.schedule.startHM) : null,
      scheduledEndTime:
        t.schedule && scheduledDate ? localTimestamp(scheduledDate, t.schedule.endHM) : null,
      completedAt: status === "done" ? today : null,
    };
  });
  await db.insert(tasks).values(taskRows);
  const taskIdByTitle = new Map(taskRows.map((t) => [t.title, t.id as string]));
  const scheduledCount = taskRows.filter((t) => t.scheduledStartTime !== null).length;
  console.log(
    `✅ tasks を ${taskRows.length} 件投入（予定 ${scheduledCount} / インボックス ${taskRows.length - scheduledCount}）`,
  );

  // time entries — 直前の完結週から過去 N 週分を生成
  const currentWeekStart = getSundayUTC(new Date());
  const defaultTargetWeek = addDaysUTC(currentWeekStart, -7);

  const entryRows: NewTimeEntry[] = [];
  WEEK_PLANS.forEach((sessions, weekIndex) => {
    const weekStart = addDaysUTC(defaultTargetWeek, -7 * weekIndex);
    for (const s of sessions) {
      const taskId = taskIdByTitle.get(s.task);
      if (!taskId) throw new Error(`タスクが見つかりません: ${s.task}`);
      const startedAt = sessionStartedAt(weekStart, s.dow, s.h);
      const endedAt = new Date(startedAt.getTime() + POMODORO_MINUTES * 60 * 1000);
      const completed = s.ok !== false;
      entryRows.push({
        id: uuidv7(),
        userId,
        taskId,
        startedAt,
        endedAt,
        durationMinutes: POMODORO_MINUTES,
        focusLevel: s.focus,
        sessionType: "pomodoro",
        completed,
        interruptionReason: completed ? null : (s.reason ?? "other"),
      });
    }
  });
  await db.insert(timeEntries).values(entryRows);

  const completedCount = entryRows.filter((e) => e.completed).length;
  console.log(
    `✅ time_entries を ${entryRows.length} 件投入（完了 ${completedCount} / 中断 ${entryRows.length - completedCount}）`,
  );

  console.log(`\nログイン: ${PERSONA.email} / ${PERSONA.password}`);
};

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
