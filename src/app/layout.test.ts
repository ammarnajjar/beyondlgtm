import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("@/lib/seo", () => ({
  siteUrl: vi.fn(() => "https://beyondlgtm.com"),
}));

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "--font-geist-sans" }),
  Geist_Mono: () => ({ variable: "--font-geist-mono" }),
}));

vi.mock("@/components/PwaInstall", () => ({ PwaInstall: () => null }));
vi.mock("@/components/PwaInstallPrompt", () => ({ PwaInstallPrompt: () => null }));

describe("Root layout metadata", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("sets metadataBase from siteUrl", async () => {
    const { metadata } = await import("@/app/layout");
    const expected = "https://beyondlgtm.com";
    expect((metadata.metadataBase as URL)?.toString().replace(/\/$/, "")).toBe(expected);
  });

  test("uses siteUrl from seo module", async () => {
    const { metadata } = await import("@/app/layout");
    const { siteUrl } = await import("@/lib/seo");
    expect((metadata.metadataBase as URL)?.toString().replace(/\/$/, "")).toBe(siteUrl());
  });

  test("sets default title", async () => {
    const { metadata } = await import("@/app/layout");
    const title = metadata.title as { default: string; template: string };
    expect(title.default).toBe("BeyondLGTM \u2014 Engineering Judgment Practice");
  });

  test("sets title template", async () => {
    const { metadata } = await import("@/app/layout");
    const title = metadata.title as { default: string; template: string };
    expect(title.template).toBe("%s | BeyondLGTM");
  });

  test("sets description", async () => {
    const { metadata } = await import("@/app/layout");
    expect(metadata.description).toContain("engineering judgment");
    expect(metadata.description).toContain("incident response");
  });

  test("sets openGraph type", async () => {
    const { metadata } = await import("@/app/layout");
    const og = metadata.openGraph as { type: string };
    expect(og.type).toBe("website");
  });

  test("sets openGraph siteName", async () => {
    const { metadata } = await import("@/app/layout");
    const og = metadata.openGraph as { siteName: string };
    expect(og.siteName).toBe("BeyondLGTM");
  });

  test("sets openGraph locale", async () => {
    const { metadata } = await import("@/app/layout");
    const og = metadata.openGraph as { locale: string };
    expect(og.locale).toBe("en_US");
  });

  test("sets twitter card", async () => {
    const { metadata } = await import("@/app/layout");
    const twitter = metadata.twitter as { card: string };
    expect(twitter.card).toBe("summary_large_image");
  });

  test("enables index and follow for robots", async () => {
    const { metadata } = await import("@/app/layout");
    const robots = metadata.robots as { index: boolean; follow: boolean };
    expect(robots.index).toBe(true);
    expect(robots.follow).toBe(true);
  });

  test("enables GoogleBot index and follow", async () => {
    const { metadata } = await import("@/app/layout");
    const robots = metadata.robots as { googleBot: { index: boolean; follow: boolean } };
    expect(robots.googleBot.index).toBe(true);
    expect(robots.googleBot.follow).toBe(true);
  });

  test("sets appleWebApp capable", async () => {
    const { metadata } = await import("@/app/layout");
    const apple = metadata.appleWebApp as { capable: boolean };
    expect(apple.capable).toBe(true);
  });

  test("sets appleWebApp statusBarStyle", async () => {
    const { metadata } = await import("@/app/layout");
    const apple = metadata.appleWebApp as { statusBarStyle: string };
    expect(apple.statusBarStyle).toBe("default");
  });

  test("sets appleWebApp title", async () => {
    const { metadata } = await import("@/app/layout");
    const apple = metadata.appleWebApp as { title: string };
    expect(apple.title).toBe("BeyondLGTM");
  });

  test("sets viewport themeColor light", async () => {
    const { viewport } = await import("@/app/layout");
    const colors = viewport?.themeColor as Array<{ media?: string; color: string }>;
    const lightTheme = colors?.find((t) => t.media?.includes("light"));
    expect(lightTheme?.color).toBe("#ffffff");
  });

  test("sets viewport themeColor dark", async () => {
    const { viewport } = await import("@/app/layout");
    const colors = viewport?.themeColor as Array<{ media?: string; color: string }>;
    const darkTheme = colors?.find((t) => t.media?.includes("dark"));
    expect(darkTheme?.color).toBe("#000000");
  });
});
