import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

let _client: ReturnType<typeof createClient>;
let _db: ReturnType<typeof drizzle>;

function getClient(): ReturnType<typeof createClient> {
  if (!_client) {
    const url = process.env.DATABASE_URL || "file:./dev.db";
    _client = createClient({
      url,
      ...(process.env.TURSO_AUTH_TOKEN ? { authToken: process.env.TURSO_AUTH_TOKEN } : {}),
    });
  }
  return _client;
}

function getDb(): ReturnType<typeof drizzle> {
  if (!_db) {
    _db = drizzle(getClient());
  }
  return _db;
}

export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_, prop) {
    return Reflect.get(getDb(), prop);
  },
  set(_, prop, value) {
    return Reflect.set(getDb(), prop, value);
  },
  has(_, prop) {
    return prop in getDb();
  },
});
