import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

describe("getTrustedOrigins", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    delete process.env.BETTER_AUTH_URL;
  });

  test("returns [BETTER_AUTH_URL] when set", async () => {
    process.env.BETTER_AUTH_URL = "https://app.beyondlgtm.com";
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual(["https://app.beyondlgtm.com"]);
  });

  test("returns empty array when BETTER_AUTH_URL is empty", async () => {
    process.env.BETTER_AUTH_URL = "";
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual([]);
  });

  test("returns empty array when BETTER_AUTH_URL is undefined", async () => {
    delete process.env.BETTER_AUTH_URL;
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual([]);
  });

  test("returns empty array when BETTER_AUTH_URL is unset", async () => {
    const { getTrustedOrigins } = await import("../lib/auth");
    expect(getTrustedOrigins()).toEqual([]);
  });
});
