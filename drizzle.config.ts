import { defineConfig } from "drizzle-kit";

const LOCAL_DB_URL = "http://127.0.0.1:8080";

const url = process.env.TURSO_DATABASE_URL ?? LOCAL_DB_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

// db:migrate:prod は DB_TARGET=production を付けて起動する。接続先が未設定だと
// ローカル(LOCAL_DB_URL)へ無言フォールバックし「本番のつもりでローカルへ適用」する事故が起きるため、
// 本番ターゲット時は接続先・トークン・非ローカルを満たさなければ即エラーで止める。
if (process.env.DB_TARGET === "production") {
  const isLocalUrl = url.includes("127.0.0.1") || url.includes("localhost");
  if (!process.env.TURSO_DATABASE_URL || !authToken || isLocalUrl) {
    throw new Error(
      "本番マイグレーションには TURSO_DATABASE_URL と TURSO_AUTH_TOKEN（非ローカル）が必須です。" +
        "ローカルへのフォールバックは禁止されています。.env.production を確認してください。",
    );
  }
}

export default defineConfig({
  schema: ["./src/external/db/drizzle.ts", "./src/external/auth/schema.ts"],
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: { url, authToken },
});
