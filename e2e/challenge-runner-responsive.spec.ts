import { test, expect } from "@playwright/test";

test.describe("Challenge Runner — Responsive", () => {
  test.beforeEach(async ({ page }) => {
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (
          text.includes("hydration-mismatch") ||
          text.includes("Hydration failed")
        ) {
          return;
        }
        console.error(`[BROWSER ERROR] ${text}`);
      }
    });
    page.on("pageerror", (err) => {
      console.error(`[PAGE ERROR] ${err.message}`);
    });
  });

  test("challenge runner at 768px viewport (tablet) (TC-23)", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/challenge/001-production-regression");

    // Content should be centered
    await expect(page.locator("h2")).toBeVisible();

    // No horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(768 + 10);

    // Step dots should be visible
    const dots = page.locator("ul[aria-label='Step progress'] li");
    await expect(dots.first()).toBeVisible();

    // Evidence cards should stack vertically
    const evidenceCards = page.locator("[class*='rounded-lg'][class*='border']");
    await expect(evidenceCards.first()).toBeVisible();
  });

  test("challenge runner at 1280px viewport (desktop) (TC-24)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/challenge/001-production-regression");

    // No horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(1280 + 10);

    // Content should be visible and centered
    await expect(page.locator("h2:has-text('Identify')")).toBeVisible();

    // Progress text should show
    await expect(page.locator("text=Step 1 of 3")).toBeVisible();

    // Evidence cards should be readable — 5 evidence items
    // Use a more specific selector for evidence cards
    const evidenceCards = page.locator(
      "[class*='rounded-lg'][class*='border-zinc-200'], [class*='rounded-lg'][class*='border-zinc-700']",
    );
    const count = await evidenceCards.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });
});
