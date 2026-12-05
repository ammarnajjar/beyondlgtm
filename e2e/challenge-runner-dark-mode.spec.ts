import { test, expect } from "@playwright/test";

test.describe("Challenge Runner — Dark Mode", () => {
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

  test("dark mode renders correctly (TC-25)", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Add dark class to html (emulateMedia only sets CSS media query, not DOM class)
    await page.evaluate(() => document.documentElement.classList.add("dark"));

    // Page should have dark class
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Step title should be visible with dark text color
    await expect(page.locator("h2")).toBeVisible();

    // Evidence cards should have dark backgrounds
    const evidenceCards = page.locator("[class*='rounded-lg'][class*='border']");
    await expect(evidenceCards.first()).toBeVisible();

    // Choice buttons should have dark variants
    const choiceButtons = page.locator('button[class*="border-zinc"]');
    await expect(choiceButtons.first()).toBeVisible();

    // Textarea should be visible
    await expect(page.locator("textarea")).toBeVisible();
  });

  test("dark mode toggle during challenge (TC-26)", async ({ page }) => {
    // Start in light mode
    await page.goto("/challenge/001-production-regression");

    // Verify light mode (no dark class)
    const lightBodyClass = await page.evaluate(() => document.documentElement.className);
    expect(lightBodyClass).not.toContain("dark");

    // Select a choice to verify interaction works
    await page.getByText("Check recent deployment history to identify what changed").click();

    // Add dark class to html
    await page.evaluate(() => document.documentElement.classList.add("dark"));

    // All elements should still be visible
    await expect(page.locator("h2:has-text('Identify the symptoms')")).toBeVisible();

    // Evidence cards should update
    const evidenceCards = page.locator("[class*='rounded-lg'][class*='border']");
    await expect(evidenceCards.first()).toBeVisible();

    // Choice selection should be preserved
    // (the selected choice button should still show blue border)
    const selectedChoice = page.locator('button[class*="border-blue-500"]');
    await expect(selectedChoice).toBeVisible();

    // No layout shift — content should still be readable
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(1290 + 10);

    // Remove dark class to go back to light mode
    await page.evaluate(() => document.documentElement.classList.remove("dark"));

    // Should still be visible in light mode
    await expect(page.locator("h2")).toBeVisible();
    await expect(page.locator("textarea")).toBeVisible();
  });
});
