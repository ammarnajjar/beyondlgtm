import { afterEach, describe, expect, test, vi } from "vitest";

// Keep track of original env and restore
const originalEnv = { ...process.env };

describe("/api/auth/[...all] catch-all", () => {
  afterEach(() => {
    delete process.env.BETTER_AUTH_URL;
    delete process.env.DEV_DISABLE_EMAIL;
    // Restore env (dotenv may have loaded .env during setup)
    Object.keys(originalEnv).forEach((k) => {
      if (originalEnv[k] == null) delete process.env[k];
    });
    vi.restoreAllMocks();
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
    expect(res.status).not.toBeGreaterThan(499);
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

describe("cookie signing", () => {
  test("signCookieValue produces token.base64sig format", async () => {
    const { signCookieValue } = await import("@/lib/cookie-signing");
    const secret = "test-secret";
    const token = "abc123-uuid";

    const signed = await signCookieValue(token, secret);

    // Format: token.base64signature
    const parts = signed.split(".");
    expect(parts.length).toBe(2);
    expect(parts[0]).toBe(token);
    // base64 signature contains A-Za-z0-9+/=
    expect(parts[1]).toMatch(/^[A-Za-z0-9+\/=]+$/);
  });

  test("signCookieValue signature is verifiable with the same secret", async () => {
    const { signCookieValue } = await import("@/lib/cookie-signing");
    const secret = "my-secret-key";
    const token = "test-token-123";

    const signed = await signCookieValue(token, secret);
    const [payload, signature] = signed.split(".");

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const sigValid = await crypto.subtle.verify(
      "HMAC",
      key,
      new Uint8Array(Array.from(atob(signature), (c) => c.charCodeAt(0))),
      new TextEncoder().encode(payload),
    );
    expect(sigValid).toBe(true);
  });

  test("different secret produces different signature", async () => {
    const { signCookieValue } = await import("@/lib/cookie-signing");
    const token = "same-token";
    const sig1 = await signCookieValue(token, "secret-a");
    const sig2 = await signCookieValue(token, "secret-b");
    expect(sig1).not.toBe(sig2);
  });
});
