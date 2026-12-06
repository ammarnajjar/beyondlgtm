import { entityKind } from "drizzle-orm/entity";
import { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core/db";
import { describe, expect, test } from "vitest";
import { db } from "../lib/db";

describe("db instance integrity", () => {
  test("db is a real Drizzle instance, not a Proxy", () => {
    // Better Auth's drizzle adapter introspects the database instance —
    // it checks constructor name, owns properties, and does instanceof.
    // A Proxy wrapper breaks all of these and silently fails (no rows
    // written to user/session tables).
    expect(db.constructor.name).toBe("LibSQLDatabase");
  });

  test("db has all required Drizzle own properties", () => {
    // These are the properties Better Auth's adapter reads during init.
    // If any are missing the adapter will fail silently (no DB writes).
    const requiredOwnProps = ["query", "$with", "dialect", "session", "_", "$client"];
    for (const prop of requiredOwnProps) {
      expect(Object.hasOwn(db, prop)).toBe(true);
    }
  });

  test("db passes instanceof BaseSQLiteDatabase", () => {
    // The drizzle adapter uses `instanceof` to verify the database type.
    // A Proxy fails this check because its internal [[Prototype]] is Object.
    expect(db).toBeInstanceOf(BaseSQLiteDatabase);
  });

  test("db constructor entityKind matches LibSQLDatabase", () => {
    // entityKind lives on the constructor, not the instance.
    // This verifies the instance is a real Drizzle class.
    const actualKind = (db.constructor as unknown as Record<symbol, unknown>)[entityKind] as
      | string
      | undefined;
    expect(actualKind).toBe("LibSQLDatabase");
  });

  test("db is not a Proxy (own properties are real, not forwarded)", () => {
    // A Proxy with a dummy target ({} as ReturnType<typeof drizzle>)
    // has zero own property names — the get trap forwards but
    // Object.getOwnPropertyNames reads the dummy target which is empty.
    // The real Drizzle instance has 8 own properties.
    const ownProps = Object.getOwnPropertyNames(db);
    expect(ownProps.length).toBeGreaterThanOrEqual(8);
  });
});
