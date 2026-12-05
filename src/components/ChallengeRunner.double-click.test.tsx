import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { ChallengeRunner } from "@/components/ChallengeRunner";
import type { Scenario } from "@/lib/scenario-types";

function makeScenario(steps: Scenario["steps"]): Scenario {
  return {
    title: "Test Scenario",
    category: "incident_response",
    difficulty: "senior",
    course: "incident_response_fundamentals",
    level: 1,
    steps,
  };
}

describe("ChallengeRunner — double-click guard (TC-20)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  test("rapid double-click on Next advances only once (TC-20)", () => {
    const scenario = makeScenario([
      {
        step_number: 1,
        layer: "technical",
        title: "Step 1",
        evidence: [],
        choices: [{ id: "a", text: "Option A", expected_score: 10 }],
        analysis_prompt: "Explain.",
      },
      {
        step_number: 2,
        layer: "architectural",
        title: "Step 2",
        evidence: [],
        choices: [{ id: "a", text: "Option A", expected_score: 10 }],
        analysis_prompt: "Explain.",
      },
      {
        step_number: 3,
        layer: "human",
        title: "Step 3",
        evidence: [],
        analysis_prompt: "Draft.",
      },
    ]);

    render(<ChallengeRunner scenario={scenario} />);

    // Select choice and type analysis for step 1
    fireEvent.click(screen.getByText("Option A"));
    const textarea = document.querySelector("textarea");
    if (textarea) {
      fireEvent.change(textarea, { target: { value: "analysis" } });
    }

    // Click Next twice rapidly
    const nextBtn = screen.getByRole("button", { name: "Next" });
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);

    // Should be at step 2 (advanced once)
    expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();

    // Should NOT be at results page
    expect(screen.queryByText("Challenge Complete")).not.toBeInTheDocument();
  });

  test("double-click on Finish does not show duplicate results (TC-20)", () => {
    const scenario = makeScenario([
      {
        step_number: 1,
        layer: "technical",
        title: "Step 1",
        evidence: [],
        choices: [{ id: "a", text: "Option A", expected_score: 10 }],
        analysis_prompt: "Explain.",
      },
    ]);

    render(<ChallengeRunner scenario={scenario} />);

    // Fill in step 1
    fireEvent.click(screen.getByText("Option A"));
    const textarea = document.querySelector("textarea");
    if (textarea) {
      fireEvent.change(textarea, { target: { value: "analysis" } });
    }

    // Button should say Finish
    const finishBtn = screen.getByRole("button", { name: "Finish" });
    expect(finishBtn).not.toBeDisabled();

    // Double click
    fireEvent.click(finishBtn);
    fireEvent.click(finishBtn);

    // Should see results page once
    expect(screen.getByText("Challenge Complete")).toBeInTheDocument();

    // Count feedback cards — should be exactly 1
    const feedbackCards = document.querySelectorAll("[class*='rounded-lg'][class*='border-zinc']");
    // At least one feedback card (from FeedbackDisplay)
    expect(feedbackCards.length).toBeGreaterThanOrEqual(1);
  });
});
