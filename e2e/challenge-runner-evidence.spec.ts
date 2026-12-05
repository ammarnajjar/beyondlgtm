import { test, expect } from "@playwright/test";

test.describe("Challenge Runner — Evidence Panel (Step 2 & 3)", () => {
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

  async function completeStep1(page: import("@playwright/test").Page) {
    // Select choice A and type analysis
    await page.getByText("Check recent deployment history to identify what changed").click();
    const textarea = page.locator("textarea");
    await textarea.fill("Error rate spike correlates with deployment at 08:05 UTC");
    // Click Next (exact: true to avoid Next.js dev tools button)
    await page.getByRole("button", { name: "Next", exact: true }).click();
    // Wait for step 2 to load
    await expect(page.locator("text=Root cause analysis")).toBeVisible();
  }

  async function completeStep2(page: import("@playwright/test").Page) {
    // Select choice A and type analysis
    await page.getByText("Connection pool exhaustion caused by slow queries introduced in v2.15.0").click();
    const textareas = page.locator("textarea");
    await textareas.last().fill("Root cause is connection pool exhaustion");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    // Wait for step 3 evidence to render
    await expect(page.locator("text=Stakeholders to notify")).toBeVisible();
  }

  test("step 2 evidence includes deployment, note, and log cards (TC-7)", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Complete step 1 to advance to step 2
    await completeStep1(page);

    // Should see deployment card with DEPLOY type label
    await expect(page.getByText("DEPLOY", { exact: true })).toBeVisible();

    // Should see note card with NOTE type label
    await expect(page.getByText("NOTE", { exact: true })).toBeVisible();

    // Should see Connection Pool Config log
    await expect(page.getByText("Connection Pool Config", { exact: true })).toBeVisible();

    // Should see Query Performance Changes log
    await expect(page.getByText("Query Performance Changes", { exact: true })).toBeVisible();

    // Should see Dependency Graph note
    await expect(page.getByText("Dependency Graph", { exact: true })).toBeVisible();

    // Should see deployment details
    await expect(page.getByText("v2.14.3 → v2.15.0")).toBeVisible();
  });

  test("step 3 evidence includes stakeholder notes, business impact, and Slack alert (TC-8)", async ({
    page,
  }) => {
    await page.goto("/challenge/001-production-regression");

    // Complete steps 1 and 2
    await completeStep1(page);
    await completeStep2(page);

    // Should see note card "Stakeholders to notify"
    await expect(page.getByText("Stakeholders to notify", { exact: true })).toBeVisible();

    // Should see metric card "Business Impact"
    await expect(page.getByText("Business Impact", { exact: true })).toBeVisible();

    // Should see Slack channel alert
    await expect(page.getByText("Internal Slack Channel", { exact: true })).toBeVisible();

    // Should see no choice selector (step 3 is analysis-only)
    await expect(page.getByText("What do you do?")).not.toBeVisible();

    // Should show the analysis prompt
    await expect(
      page.getByText("Draft a brief incident update for the Engineering VP"),
    ).toBeVisible();
  });
});
