import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql";
import { Hono } from "hono";
import { uuidv7 } from "uuidv7";

import { pocPings } from "../external/db/drizzle";

type Bindings = {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN?: string;
};

const app = new Hono<{ Bindings: Bindings }>();

const getDb = (env: Bindings) => {
  const client = createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
  return drizzle(client);
};

app.get("/", (c) => c.json({ ok: true, service: "pomovue" }));

app.get("/api/_poc/pings", async (c) => {
  const db = getDb(c.env);
  const rows = await db.select().from(pocPings);
  return c.json({ data: rows });
});

app.post("/api/_poc/pings", async (c) => {
  const body = await c.req.json<{ message?: string }>();
  const db = getDb(c.env);
  const row = { id: uuidv7(), message: body.message ?? "hello", createdAt: new Date() };
  await db.insert(pocPings).values(row);
  return c.json({ data: row }, 201);
});

export default app;
