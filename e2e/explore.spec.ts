import { test, expect } from "@playwright/test";

test.describe("Application Exploration", () => {
  // Capture all console messages during tests for review
  test.beforeEach(async ({ page }) => {
    page.on("console", (msg) => {
      const text = msg.text();
      if (msg.type() === "error") {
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

  test("homepage renders core content", async ({ page }) => {
    await page.goto("/");

    // Should have the main heading
    await expect(page.locator("h1")).toContainText("BeyondLGTM");

    // Should have the description paragraph
    await expect(page.locator("p")).toContainText("Engineering judgment");

    // Should have the sign-in link
    const signInLink = page.locator('a[href="/login"]');
    await expect(signInLink).toBeVisible();

    // Should not have a 404
    await expect(page.locator("h1")).not.toContainText("404");
  });

  test("login page renders without crashes", async ({ page }) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBeLessThan(500);

    // Should have a card-like container
    const card = page.locator('[data-slot="card"]');
    await expect(card.first()).toBeVisible();

    // Should have the sign-in heading (CardTitle)
    await expect(page.locator("div.font-heading")).toContainText("Sign in");

    // Should have an email input
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });

  test("dev preview page loads with sample data", async ({ page }) => {
    await page.goto("/dev/preview");

    // Should have the JSON textarea
    const jsonTextarea = page.locator('textarea');
    await expect(jsonTextarea).toBeVisible();

    // Should have a render button
    const renderButton = page.locator('button:has-text("Render Scenario")');
    await expect(renderButton).toBeVisible();

    // The sample scenario should already be in the textarea
    const jsonContent = await jsonTextarea.inputValue();
    expect(jsonContent.length).toBeGreaterThan(100);
  });

  test("dev preview renders scenario on click", async ({ page }) => {
    await page.goto("/dev/preview");

    // Click render button
    const renderButton = page.locator('button:has-text("Render Scenario")');
    await renderButton.click();

    // Should show the scenario title
    await expect(page.locator("h1")).toContainText("The Production Regression");

    // Should show evidence cards
    const evidenceItems = page.locator('[class*="border"]');
    await expect(evidenceItems.first()).toBeVisible();
  });

  test("dev preview handles invalid JSON", async ({ page }) => {
    await page.goto("/dev/preview");

    const jsonTextarea = page.locator('textarea');
    await jsonTextarea.clear();
    await jsonTextarea.fill("invalid json {{{");

    const renderButton = page.locator('button:has-text("Render Scenario")');
    await renderButton.click();

    // Should show an error message (red bordered div)
    const errorEl = page.locator('[class*="border-red-"]');
    await expect(errorEl.first()).toBeVisible();
  });

  test("dashboard page loads", async ({ page }) => {
    const response = await page.goto("/dashboard");
    expect(response?.status()).toBeLessThan(500);

    // Should load without crash
    await expect(page.locator("body")).toBeVisible();
  });

  test("all routes return non-500 status codes", async ({ page }) => {
    const routes = ["/", "/login", "/dashboard", "/dev/preview"];

    for (const route of routes) {
      const response = await page.goto(route);
      const status = response ? response.status() : 0;

      if (status >= 500) {
        console.error(`Server error on ${route}: ${status}`);
      }
      expect(status).toBeLessThan(500);
    }
  });

  test("responsive layout on mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    // Content should be visible
    await expect(page.locator("h1")).toBeVisible();

    // Should not have horizontal overflow
    const body = page.locator("body");
    const boundingBox = await body.boundingBox();
    expect(boundingBox?.width).toBeLessThanOrEqual(375);
  });

  test("accessibility - heading structure", async ({ page }) => {
    await page.goto("/");

    // Should have at least one heading
    const headings = page.locator("h1, h2, h3");
    await expect(headings.first()).toBeVisible();
  });
});
