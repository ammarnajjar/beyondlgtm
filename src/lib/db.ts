import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

let _client: ReturnType<typeof createClient> | undefined;
let _db: ReturnType<typeof drizzle> | undefined;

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

let _resolvedDb: ReturnType<typeof drizzle> | null = null;

function resolveDb(): ReturnType<typeof drizzle> {
  if (!_resolvedDb) {
    _resolvedDb = getDb();
  }
  return _resolvedDb;
}

// Eagerly resolve on import so that Better Auth's drizzle adapter
// receives the real Drizzle instance (not a Proxy) for introspection.
export const db = resolveDb();
