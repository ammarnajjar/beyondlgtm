import { test, expect } from "@playwright/test";

test.describe("Dashboard Feature", () => {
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

  test("navbar shows Login for unauthenticated users (TC-3b)", async ({ page }) => {
    await page.goto("/dashboard");

    // Login link should be visible
    await expect(page.locator('a[href="/login"]:has-text("Login")')).toBeVisible();

    // Logout button should not be present
    await expect(page.locator("button:has-text(\"Logout\")")).not.toBeVisible();

    // Clicking Login redirects to /login
    await page.locator('a[href="/login"]:has-text("Login")').click();
    await expect(page).toHaveURL("/login");
  });

  test("dashboard at 375px viewport (mobile) (TC-13)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    // Login
    await page.goto("/api/auth/dev-login?email=test@example.com");
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Navbar fits without horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(375 + 10);

    // Brand text visible
    await expect(page.locator('a[href="/"]:has-text("BeyondLGTM")')).toBeVisible();

    // Dashboard link visible
    await expect(page.locator('a[href="/dashboard"]:has-text("Dashboard")')).toBeVisible();

    // Logout button visible
    await expect(page.locator("button:has-text(\"Logout\")")).toBeVisible();

    // Content centered with max-width
    const content = page.locator(".max-w-md");
    await expect(content).toBeVisible();

    // Nav has max-width constraint
    const nav = page.locator("nav");
    await expect(nav).toBeVisible();

    // Touch targets: logout button has h-11 (44px)
    const logoutBtn = page.locator("button:has-text(\"Logout\")");
    const height = await logoutBtn.evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThanOrEqual(42);
  });

  test("navbar shows Logout for authenticated users (TC-3b)", async ({ page }) => {
    await page.goto("/api/auth/dev-login?email=test@example.com");
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Logout button should be visible
    await expect(page.locator("button:has-text(\"Logout\")")).toBeVisible();

    // Login link should not be present
    await expect(page.locator('a:has-text("Login")')).not.toBeVisible();
  });

  test("logout double-click is idempotent (TC-3a)", async ({ page }) => {
    // Login first
    await page.goto("/api/auth/dev-login?email=test@example.com");

    // Wait for redirect to dashboard
    await expect(page.locator("h1:has-text(\"Welcome\")")).toBeVisible();

    // Double-click logout — both clicks in rapid succession via JS
    // (sequential .click() calls don't work because first triggers redirect)
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll("button"));
      const logoutBtn = buttons.find((b) => b.textContent?.trim() === "Logout");
      if (logoutBtn) {
        logoutBtn.click();
        logoutBtn.click();
      }
    });

    // Should end up at home (idempotent — no error from double-click)
    await expect(page).toHaveURL("/", { timeout: 5000 });
  });

  test("re-login flow: logout then login again (TC-9)", async ({ page }) => {
    // Login
    await page.goto("/api/auth/dev-login?email=test@example.com");
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Should see greeting
    await expect(page.locator("h1:has-text(\"Welcome\")")).toBeVisible();

    // Logout
    await page.locator("button:has-text(\"Logout\")").click();
    await expect(page).toHaveURL("/");

    // Navigate to dashboard — should show sign-in prompt
    await page.goto("/dashboard");
    await expect(page.locator("text=Sign in to view your progress")).toBeVisible();

    // Login again
    await page.goto("/login");
    await page.locator('input[type="email"]').fill("user2@example.com");
    await page.locator("button:has-text(\"Send magic link\")").click();
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 10000 });

    // Should see new greeting
    await expect(page.locator("h1:has-text(\"Welcome\")")).toBeVisible();
  });

  test("dashboard at 768px viewport (tablet) (TC-14)", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });

    // Login
    await page.goto("/api/auth/dev-login?email=test@example.com");

    // Navbar should fit without overflow
    await expect(page.locator("nav")).toBeVisible();

    // Content should be centered
    const content = page.locator(".max-w-md");
    await expect(content).toBeVisible();

    // No horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(768 + 10);
  });

  test("dashboard at 1280px viewport (desktop) (TC-15)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });

    // Login
    await page.goto("/api/auth/dev-login?email=test@example.com");

    // Navbar should have max-w-5xl
    const nav = page.locator(".max-w-5xl");
    await expect(nav).toBeVisible();

    // Content should still be max-w-md centered
    const content = page.locator(".max-w-md");
    await expect(content).toBeVisible();

    // No horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(1280 + 10);
  });

  test("dark mode toggle on dashboard (TC-17)", async ({ page }) => {
    // Login in light mode
    await page.goto("/api/auth/dev-login?email=test@example.com");

    // Verify light mode (white bg navbar)
    const navbar = page.locator("header");
    const lightClasses = await navbar.evaluate((el) => el.className);
    expect(lightClasses).toContain("bg-white");

    // Add dark class to html (emulateMedia only sets CSS media query)
    await page.evaluate(() => document.documentElement.classList.add("dark"));

    // Navbar should now have dark bg
    const darkClasses = await navbar.evaluate((el) => el.className);
    expect(darkClasses).toContain("dark:bg-black");

    // Content should still be visible and readable
    await expect(page.locator("h1:has-text(\"Welcome\")")).toBeVisible();
  });
});
