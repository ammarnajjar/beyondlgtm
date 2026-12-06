import { describe, expect, test, vi } from "vitest";

vi.mock("@/lib/seo", () => ({
  siteUrl: vi.fn(() => "https://beyondlgtm.com"),
}));

describe("robots", () => {
  test("returns allow rule for all paths", async () => {
    const { default: robots } = await import("@/app/robots");
    const result = robots();
    const rules = result.rules as Array<{ userAgent: string; allow: string; disallow: string[] }>;

    expect(rules[0].userAgent).toBe("*");
    expect(rules[0].allow).toBe("/");
  });

  test("disallows admin and internal paths", async () => {
    const { default: robots } = await import("@/app/robots");
    const result = robots();
    const rules = result.rules as Array<{ userAgent: string; allow: string; disallow: string[] }>;

    expect(rules[0].disallow).toEqual(["/dashboard", "/challenge", "/api/", "/dev", "/login"]);
  });

  test("returns sitemap URL", async () => {
    const { default: robots } = await import("@/app/robots");
    const result = robots();

    expect(result.sitemap).toBe("https://beyondlgtm.com/sitemap.xml");
  });

  test("uses siteUrl from seo module", async () => {
    const { siteUrl } = await import("@/lib/seo");
    const { default: robots } = await import("@/app/robots");
    const result = robots();

    expect(result.sitemap).toContain(siteUrl());
  });

  test("has exactly one rules entry", async () => {
    const { default: robots } = await import("@/app/robots");
    const result = robots();

    expect(result.rules).toHaveLength(1);
  });
});
