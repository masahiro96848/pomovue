import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const pocPings = sqliteTable("poc_pings", {
  id: text("id").primaryKey(),
  message: text("message").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export type PocPing = typeof pocPings.$inferSelect;
export type NewPocPing = typeof pocPings.$inferInsert;
