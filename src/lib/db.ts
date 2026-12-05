import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

let _client: ReturnType<typeof createClient>;
let _db: ReturnType<typeof drizzle>;

function getClient() {
  if (!_client) {
    const url = process.env.DATABASE_URL || "libsql://file:./dev.db";
    _client = createClient({ url });
  }
  return _client;
}

export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_, prop) {
    if (!_db) {
      _db = drizzle(getClient());
    }
    return Reflect.get(_db, prop);
  },
  set(_, prop, value) {
    if (!_db) {
      _db = drizzle(getClient());
    }
    return Reflect.set(_db, prop, value);
  },
});
