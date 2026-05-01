/**
 * Pomovue — Seed Script
 *
 * 3つのペルソナでテストデータを生成:
 *
 * | ペルソナ           | メール               | 用途                                   |
 * |--------------------|----------------------|----------------------------------------|
 * | パワーユーザー     | test001@sample.com   | インサイト・振り返りの充実表示          |
 * | 新規ユーザー       | test002@sample.com   | オンボーディング・空状態の確認          |
 * | カジュアルユーザー | test003@sample.com   | 機能ゲート解放の境目テスト              |
 *
 * 実行: npm run seed
 */

import "dotenv/config";

import { cleanup, ensureUser } from "./seed/auth";
import { prisma } from "./seed/client";
import { CASUAL_USER, seedCasualUser } from "./seed/personas/casual-user";
import { NEW_USER, seedNewUser } from "./seed/personas/new-user";
import { POWER_USER, seedPowerUser } from "./seed/personas/power-user";

// ---------- 環境ガード ----------
// preview・本番への誤実行を防止

const BLOCKED_ENVS = ["production", "preview"];
const env = process.env.NODE_ENV ?? "";

if (BLOCKED_ENVS.includes(env)) {
  console.error(`❌ Seed はローカル環境専用です (NODE_ENV=${env} では実行できません)`);
  process.exit(1);
}

if (process.env.VERCEL) {
  console.error("❌ Seed は Vercel 上では実行できません");
  process.exit(1);
}

// ---------- メイン ----------

const PERSONAS = [
  { def: POWER_USER, seed: seedPowerUser },
  { def: NEW_USER, seed: seedNewUser },
  { def: CASUAL_USER, seed: seedCasualUser },
] as const;

async function main(): Promise<void> {
  console.warn("🌱 Seeding database (local only)...\n");

  let successCount = 0;
  const errors: { label: string; error: unknown }[] = [];

  for (const { def, seed } of PERSONAS) {
    console.warn(`── ${def.label} (${def.email}) ──`);
    console.warn(`   パスワード: ${def.password}`);

    try {
      const userId = await ensureUser(def);
      await cleanup(userId);
      await seed(userId);
      successCount++;
      console.warn(`   ✅ ${def.label} 完了\n`);
    } catch (e) {
      errors.push({ label: def.label, error: e });
      console.error(`   ❌ ${def.label} 失敗 — データはロールバックされません`);
      console.error(`   エラー: ${e instanceof Error ? e.message : String(e)}\n`);
    }
  }

  // サマリー
  console.warn("════════════════════════════════");
  console.warn(`  成功: ${successCount} / ${PERSONAS.length} ペルソナ`);

  if (errors.length > 0) {
    console.error(`  失敗: ${errors.map((e) => e.label).join(", ")}`);
    console.warn("════════════════════════════════\n");

    for (const { label, error } of errors) {
      console.error(`\n── ${label} のエラー詳細 ──`);
      console.error(error);
    }

    process.exit(1);
  }

  console.warn("════════════════════════════════");
  console.warn("\n✅ Seed completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seed スクリプトの実行に失敗しました:");
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
