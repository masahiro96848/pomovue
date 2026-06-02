import { sql } from "drizzle-orm";
import { integer } from "drizzle-orm/sqlite-core";

// createdAt / updatedAt の共通カラム。各テーブルで spread して使う。
// INSERT 時は DB 側 default、UPDATE 時は $onUpdate でアプリが現在時刻を set する。
export const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`)
    .$onUpdate(() => new Date()),
};
