import { test, expect } from "@playwright/test";

test.describe("Challenge Runner - 001 Production Regression", () => {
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

  test("challenge page loads with all UI elements", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Should have step title and layer label
    await expect(page.locator("h2")).toContainText("Identify the symptoms");
    await expect(page.locator("text=technical")).toBeVisible();

    // Should show progress text
    await expect(page.locator("text=Step 1 of 3")).toBeVisible();

    // Should show step indicator dots
    const dots = page.locator("ul[aria-label='Step progress'] li");
    await expect(dots).toHaveCount(3);

    // Should show evidence cards
    const evidenceCards = page.locator("[class*='border-zinc-200']");
    await expect(evidenceCards.first()).toBeVisible();
  });

  test("evidence panel renders all card types with severity", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Critical severity card should have red accent bar
    const redBars = page.locator("[class*='bg-red-500']");
    await expect(redBars.first()).toBeVisible();

    // Warning severity card should have amber accent bar
    const amberBars = page.locator("[class*='bg-amber-500']");
    await expect(amberBars.first()).toBeVisible();

    // Type labels should appear (use .first() to avoid strict mode on duplicates)
    await expect(page.locator("text=METRIC").first()).toBeVisible();
    await expect(page.locator("text=LOG").first()).toBeVisible();
    await expect(page.locator("text=ALERT").first()).toBeVisible();

    // Timestamp should appear on alert card
    await expect(page.locator("text=2026-12-05T08:15:00Z")).toBeVisible();
  });

  test("choice selector renders and handles selection", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Should have all choice texts
    await expect(page.locator("text=Check recent deployment history")).toBeVisible();
    await expect(page.locator("text=Restart all application servers")).toBeVisible();
    await expect(page.locator("text=Scale up the database")).toBeVisible();

    // Select a choice
    await page.locator("text=Check recent deployment history").click();

    // Selected state: blue border + background
    const selectedBtn = page.locator("button.border-blue-500");
    await expect(selectedBtn).toBeVisible();

    // Checkmark should replace the letter
    await expect(page.locator("text=✓")).toBeVisible();
  });

  test("step 1 requires both choice and analysis before advancing", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Initially, Next should be disabled (no choice, no analysis)
    const nextBtn = page.locator("button:has-text('Next')");
    await expect(nextBtn).toBeDisabled();

    // Select a choice but don't write analysis
    await page.locator("text=Check recent deployment history").click();

    // Next should still be disabled (missing analysis)
    await expect(nextBtn).toBeDisabled();

    // Write some analysis text
    await page.locator("textarea").first().fill(
      "The error rate spike correlates with the deployment timing.",
    );

    // Next should now be enabled
    await expect(nextBtn).toBeEnabled();
  });

  test("navigation: step 1 → step 2 → step 3", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Step 1: select choice + write analysis
    await page.locator("text=Check recent deployment history").click();
    await page.locator("textarea").first().fill(
      "Connection pool looks exhausted based on logs.",
    );

    // Advance to step 2
    await page.locator("button:has-text('Next')").click();
    await expect(page.locator("text=Root cause analysis")).toBeVisible();
    await expect(page.locator("text=Step 2 of 3")).toBeVisible();

    // Step 2: select choice + write analysis
    await page.locator(
      "text=Connection pool exhaustion caused by slow queries",
    ).click();
    await page.locator("textarea").first().fill(
      "v2.15.0 introduced a slow JOIN query that saturated the pool.",
    );

    // Advance to step 3
    await page.locator("button:has-text('Next')").click();
    await expect(page.locator("text=Communicate the incident")).toBeVisible();
    await expect(page.locator("text=Step 3 of 3")).toBeVisible();
    await expect(page.locator("text=architectural")).not.toBeVisible();
    await expect(page.locator("text=human")).toBeVisible();

    // Step 3: analysis only (no choices)
    await expect(page.locator("text=What do you do?")).not.toBeVisible();

    // Write analysis for step 3
    await page.locator("textarea").first().fill(
      "Critical incident since 08:05 UTC. Investigating. Next update in 15 minutes.",
    );

    // Finish
    await page.locator("button:has-text('Finish')").click();

    // Should see results page
    await expect(page.locator("text=Challenge Complete")).toBeVisible();
  });

  test("results page shows total score and step breakdown", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Complete all steps with correct choices
    await page.locator("text=Check recent deployment history").click();
    await page.locator("textarea").first().fill("Assessment text");

    await page.locator("button:has-text('Next')").click();
    await page.locator(
      "text=Connection pool exhaustion caused by slow queries",
    ).click();
    await page.locator("textarea").first().fill("Root cause text");

    await page.locator("button:has-text('Next')").click();
    await page.locator("textarea").first().fill("Incident update text");

    await page.locator("button:has-text('Finish')").click();

    // Total score display
    await expect(page.locator("text=Total Score")).toBeVisible();
    await expect(page.locator("text=/ 30")).toBeVisible();

    // Step breakdown section
    await expect(page.locator("text=Step Breakdown")).toBeVisible();

    // Individual step scores should render
    await expect(page.locator("text=1. Identify the symptoms")).toBeVisible();
    await expect(page.locator("text=2. Root cause analysis")).toBeVisible();
    await expect(page.locator("text=3. Communicate the incident")).toBeVisible();

    // All steps should score 10 (correct choices + analysis written)
    await expect(page.locator("text=10/10").first()).toBeVisible();
  });

  test("back button navigates to previous step", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Go to step 2
    await page.locator("text=Check recent deployment history").click();
    await page.locator("textarea").first().fill("Analysis");
    await page.locator("button:has-text('Next')").click();
    await expect(page.locator("text=Step 2 of 3")).toBeVisible();

    // Go back
    await page.locator("text=Back").click();
    await expect(page.locator("text=Step 1 of 3")).toBeVisible();
    await expect(page.locator("text=Identify the symptoms")).toBeVisible();

    // State should be preserved: choice and analysis should still be filled
    await expect(page.locator("text=✓")).toBeVisible();
    const textarea = page.locator("textarea");
    const content = await textarea.first().inputValue();
    expect(content).toContain("Analysis");
  });

  test("back button disabled on step 1", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    const backBtn = page.locator("text=Back");
    await expect(backBtn).toBeDisabled();
  });

  test("results page retry resets all state", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Complete the challenge
    await page.locator("text=Check recent deployment history").click();
    await page.locator("textarea").first().fill("Analysis");
    await page.locator("button:has-text('Next')").click();
    await page.locator(
      "text=Connection pool exhaustion caused by slow queries",
    ).click();
    await page.locator("textarea").first().fill("Root cause");
    await page.locator("button:has-text('Next')").click();
    await page.locator("textarea").first().fill("Incident update");
    await page.locator("button:has-text('Finish')").click();

    // On results page, retry
    await page.locator("text=Retry Challenge").click();

    // Should be back at step 1 with clean state
    await expect(page.locator("text=Step 1 of 3")).toBeVisible();
    await expect(page.locator("text=Challenge Complete")).not.toBeVisible();

    // No choices should be selected
    await expect(page.locator("text=✓")).not.toBeVisible();

    // Textarea should be empty
    const textarea = page.locator("textarea");
    const content = await textarea.first().inputValue();
    expect(content).toBe("");
  });

  test("character counter shows current count", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Initially should show 0 / 500
    await expect(page.locator("text=0 / 500")).toBeVisible();

    // Type some text
    await page.locator("textarea").first().fill("Hello world");

    // Should update to show current count
    await expect(page.locator("text=11 / 500")).toBeVisible();
  });

  test("step dots show correct visual state", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // All 3 dots visible
    const dots = page.locator("ul[aria-label='Step progress'] li");
    await expect(dots).toHaveCount(3);

    // First dot should be highlighted (current)
    const currentDot = page.locator("ul[aria-label='Step progress'] li.ring-2");
    await expect(currentDot).toHaveCount(1);

    // Advance to step 2
    await page.locator("text=Check recent deployment history").click();
    await page.locator("textarea").first().fill("Analysis");
    await page.locator("button:has-text('Next')").click();

    // First dot should now be filled (not current), second should be current
    const filledDot = page.locator(
      "ul[aria-label='Step progress'] li.bg-blue-500:not(.ring-2)",
    );
    await expect(filledDot).toHaveCount(1);
  });

  test("evidence cards with same type render with unique keys", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Step 1 has 2 METRIC cards and 2 LOG cards
    // Count type badge elements inside the evidence panel container
    const typeBadges = page.locator("[class*='uppercase tracking-wider']");
    const metricBadges = typeBadges.filter({ hasText: "METRIC" });
    const logBadges = typeBadges.filter({ hasText: "LOG" });
    await expect(metricBadges).toHaveCount(2);
    await expect(logBadges).toHaveCount(2);
  });

  test("evidence type label + timestamp layout", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // The PagerDuty Alert card has a timestamp
    const alertCard = page.locator("text=CRITICAL: Error rate exceeds 5%");
    await expect(alertCard).toBeVisible();

    // Timestamp should be present
    await expect(page.locator("text=2026-12-05T08:15:00Z")).toBeVisible();
  });

  test("step 3 has no choice selector, analysis only", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Advance to step 3
    await page.locator("text=Check recent deployment history").click();
    await page.locator("textarea").first().fill("Analysis");
    await page.locator("button:has-text('Next')").click();
    await page.locator(
      "text=Connection pool exhaustion caused by slow queries",
    ).click();
    await page.locator("textarea").first().fill("Root cause");
    await page.locator("button:has-text('Next')").click();

    // Should NOT have choice buttons or "What do you do?" label
    await expect(page.locator("text=What do you do?")).not.toBeVisible();

    // Should have analysis textarea
    await expect(page.locator("text=Analysis")).toBeVisible();

    // Submit should say "Finish" on step 3
    await page.locator("textarea").first().fill("Incident update text");
    await expect(page.locator("button:has-text('Finish')")).toBeVisible();
  });

  test("mobile viewport renders correctly", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/challenge/001-production-regression");

    // All content should be visible
    await expect(page.locator("text=Identify the symptoms")).toBeVisible();
    await expect(page.locator("text=Step 1 of 3")).toBeVisible();

    // No horizontal overflow
    const body = page.locator("body");
    const bbox = await body.boundingBox();
    expect(bbox?.width).toBeLessThanOrEqual(375);

    // All evidence cards visible
    await expect(page.locator("text=METRIC")).toHaveCount(2);
  });

  test("navigation buttons have correct disabled state logic", async ({ page }) => {
    await page.goto("/challenge/001-production-regression");

    // Step 1 has both choices and analysis_prompt
    // Empty: Next disabled
    await expect(page.locator("button:has-text('Next')")).toBeDisabled();

    // Analysis only (no choice): still disabled
    await page.locator("textarea").first().fill("Some analysis text");
    await expect(page.locator("button:has-text('Next')")).toBeDisabled();

    // Step with only analysis (step 3) should behave differently
    // First get to step 3
    await page.locator("text=Check recent deployment history").click();
    await page.locator("button:has-text('Next')").click();
    await page.locator(
      "text=Connection pool exhaustion caused by slow queries",
    ).click();
    await page.locator("textarea").first().fill("Root cause text");
    await page.locator("button:has-text('Next')").click();

    // Step 3 has analysis only - should be enabled with just analysis
    await expect(page.locator("button:has-text('Finish')")).toBeDisabled();
    await page.locator("textarea").first().fill("Update text");
    await expect(page.locator("button:has-text('Finish')")).toBeEnabled();
  });
});
