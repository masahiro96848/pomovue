// ローカル DB を初期化する（全テーブル削除 → migration 再適用）。
// Drizzle Kit には reset コマンドが無いため自前で用意している。
// 本番 DB を誤って初期化しないよう、接続先がローカルでなければ中止する。

import { execSync } from "node:child_process";

import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL ?? "http://127.0.0.1:8080";

const isLocalUrl =
  url.startsWith("http://127.0.0.1") ||
  url.startsWith("http://localhost") ||
  url.startsWith("file:") ||
  url.includes(":memory:");

if (!isLocalUrl) {
  console.error(
    `db:reset はローカル DB 専用です。接続先=${url} はローカルではないため中止しました。`,
  );
  process.exit(1);
}

const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

// 全ユーザーテーブル（sqlite_ 内部テーブルを除く）を取得して削除する。
// __drizzle_migrations も削除されるため、再 migrate で履歴ごと作り直される。
const { rows } = await client.execute(
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
);

// DROP は executeMultiple で 1 接続にまとめる。
// 個別 execute だと PRAGMA foreign_keys = OFF が次のリクエストに引き継がれず、
// 親テーブル削除後に子テーブルを DROP すると FK 検証が走って失敗するため。
const dropSql = [
  "PRAGMA foreign_keys = OFF;",
  ...rows.map(({ name }) => `DROP TABLE IF EXISTS "${name}";`),
  "PRAGMA foreign_keys = ON;",
].join("\n");

await client.executeMultiple(dropSql);
client.close();

console.log(`全テーブルを削除しました（${rows.length} 件）。migration を再適用します...`);
execSync("npm run db:migrate", { stdio: "inherit" });
