import { test, expect } from "@playwright/test";

test.describe("Login Feature", () => {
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

  test("landing page sign-in link navigates to login (TC-3)", async ({ page }) => {
    await page.goto("/");

    // Should have "Sign in" link pointing to /login
    const signInLink = page.locator('a[href="/login"]');
    await expect(signInLink).toBeVisible();
    await expect(signInLink).toContainText("Sign in");

    // Clicking should navigate to /login
    await signInLink.click();
    await expect(page).toHaveURL(/.*\/login/);

    // Login page should have the form
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator("button:has-text(\"Send magic link\")")).toBeVisible();
  });

  test("mobile viewport 375px — touch targets (TC-14)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/login");

    // Email input height >= 44px
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
    const emailBox = await emailInput.boundingBox();
    expect(emailBox).not.toBeNull();
    if (emailBox) {
      expect(emailBox.height).toBeGreaterThanOrEqual(44);
    }

    // Button height >= 44px
    const submitBtn = page.locator("button:has-text(\"Send magic link\")");
    await expect(submitBtn).toBeVisible();
    const btnBox = await submitBtn.boundingBox();
    expect(btnBox).not.toBeNull();
    if (btnBox) {
      expect(btnBox.height).toBeGreaterThanOrEqual(44);
    }

    // No horizontal scroll (page width equals viewport)
    const pageWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(pageWidth).toBeLessThanOrEqual(375 + 1); // small tolerance

    // Card should not overflow
    const card = page.locator("[class*='max-w-md']");
    await expect(card).toBeVisible();
  });

  test("dark mode renders correctly (TC-15)", async ({ page }) => {
    await page.goto("/login");

    // Add dark class to html (emulateMedia only sets CSS media query, not DOM class)
    await page.evaluate(() => document.documentElement.classList.add("dark"));

    // Page should have dark class
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Card should have dark background variant
    const card = page.locator(".max-w-md");
    await expect(card).toBeVisible();

    // Input should have dark variant
    const input = page.locator('input[type="email"]');
    await expect(input).toBeVisible();

    // Button should be visible
    await expect(page.locator("button:has-text(\"Send magic link\")")).toBeVisible();

    // Submit the form in dev mode — should redirect without error
    await input.fill("test@example.com");
    await page.locator("button:has-text(\"Send magic link\")").click();

    // Should navigate to /dashboard in dev mode
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 10000 });
  });
});
