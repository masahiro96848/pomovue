import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    // CLI（migrate / generate）: 直接接続（5432）
    // Prisma Client のランタイムもこの URL を参照する
    url: process.env["DIRECT_URL"] ?? "",
  },
});
