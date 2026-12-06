import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

describe("getTrustedOrigins", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    delete process.env.BETTER_AUTH_URL;
  });

  test("returns [BETTER_AUTH_URL, workers-dev] when set", async () => {
    process.env.BETTER_AUTH_URL = "https://app.beyondlgtm.com";
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual([
      "https://app.beyondlgtm.com",
      "https://beyondlgtm.najjarammar.workers.dev",
    ]);
  });

  test("returns localhost fallback when BETTER_AUTH_URL is empty", async () => {
    process.env.BETTER_AUTH_URL = "";
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual(["http://localhost:3000"]);
  });

  test("returns localhost fallback when BETTER_AUTH_URL is undefined", async () => {
    delete process.env.BETTER_AUTH_URL;
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual(["http://localhost:3000"]);
  });
});
