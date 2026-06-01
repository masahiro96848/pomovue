import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: ["./src/external/db/drizzle.ts", "./src/external/auth/schema.ts"],
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL ?? "http://127.0.0.1:8080",
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});
