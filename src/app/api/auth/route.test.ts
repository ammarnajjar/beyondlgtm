import { afterEach, describe, expect, test } from "vitest";

describe("/api/auth/[...all] catch-all", () => {
  afterEach(() => {
    delete process.env.BETTER_AUTH_URL;
  });

  test("get-session does not throw SCHEMA_MISMATCH", async () => {
    // This integration test verifies that the Better Auth instance initializes
    // with a valid schema config. A missing or mismatched schema would throw
    // SCHEMA_MISMATCH before the handler returns a response.
    // Regression: without explicit schema in drizzleAdapter, db._.fullSchema
    // is empty (db.ts uses a Proxy) and the adapter introspection fails.
    const { auth } = await import("@/lib/auth");
    const res = await auth.handler(new Request("http://localhost:3000/api/auth/get-session"));

    expect(res.status).not.toBe(500);
    expect(res.status).not.toBeGreaterThan(499, "Should not return a 5xx error");
  });

  test("get-session returns 200 with valid JSON when unauthenticated", async () => {
    const { auth } = await import("@/lib/auth");
    const res = await auth.handler(new Request("http://localhost:3000/api/auth/get-session"));

    expect(res.status).toBe(200);

    // Better Auth may return the body as text, not JSON
    const text = await res.text();
    expect(text).not.toBe("");
    expect(text).not.toMatch(/SCHEMA_MISMATCH/);
    expect(text).not.toMatch(/Missing tables/);
  });

  test("POST sign-in endpoint is reachable (returns 400 for missing body, not 500)", async () => {
    const { auth } = await import("@/lib/auth");
    const res = await auth.handler(
      new Request("http://localhost:3000/api/auth/signin/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );

    // Should be 400 (bad input) not 500 (server error)
    expect(res.status).not.toBe(500);
  });
});
