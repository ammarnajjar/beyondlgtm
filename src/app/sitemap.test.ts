import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("@/lib/seo", () => ({
  siteUrl: vi.fn(() => "https://beyondlgtm.com"),
}));

describe("sitemap", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("returns a single entry", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    expect(result).toHaveLength(1);
  });

  test("url uses siteUrl", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    expect(result[0].url).toBe("https://beyondlgtm.com");
  });

  test("uses siteUrl from seo module", async () => {
    const { siteUrl } = await import("@/lib/seo");
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    expect(result[0].url).toBe(siteUrl());
  });

  test("lastModified is a valid Date", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    const lastMod = result[0].lastModified as Date;
    expect(lastMod).toBeInstanceOf(Date);
    expect(lastMod.getTime()).toBeGreaterThan(0);
  });

  test("lastModified is recent (scenarios dir exists with files)", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    const lastMod = result[0].lastModified as Date;
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    expect(lastMod.getTime()).toBeGreaterThan(oneYearAgo.getTime());
  });

  test("changeFrequency is weekly", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    expect(result[0].changeFrequency).toBe("weekly");
  });

  test("priority is 1", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    expect(result[0].priority).toBe(1);
  });

  test("url is the homepage not a subpath", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const result = sitemap();

    expect(result[0].url).not.toContain("/challenge");
    expect(result[0].url).not.toContain("/dashboard");
  });
});
