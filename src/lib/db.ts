import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

let _client: ReturnType<typeof createClient>;
let _db: ReturnType<typeof drizzle>;
let _initializing = false;

function getClient(): ReturnType<typeof createClient> {
  if (!_client) {
    const url = process.env.DATABASE_URL || "libsql://file:./dev.db";
    _client = createClient({ url });
  }
  return _client;
}

function getDb(): ReturnType<typeof drizzle> {
  if (!_initializing && !_db) {
    _initializing = true;
    _db = drizzle(getClient());
    _initializing = false;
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
