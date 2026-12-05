import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { ChallengeRunner } from "@/components/ChallengeRunner";
import type { Scenario } from "@/lib/scenario-types";

const baseScenario: Scenario = {
  title: "Test Scenario",
  category: "incident_response",
  difficulty: "senior",
  course: "incident_response_fundamentals",
  level: 1,
  steps: [
    {
      step_number: 1,
      layer: "technical",
      title: "Step 1",
      evidence: [],
      choices: [
        { id: "a", text: "Option A", expected_score: 10 },
        { id: "b", text: "Option B", expected_score: 2 },
      ],
      analysis_prompt: "Explain your reasoning.",
    },
    {
      step_number: 2,
      layer: "architectural",
      title: "Step 2",
      evidence: [],
      choices: [{ id: "a", text: "Option A", expected_score: 10 }],
      analysis_prompt: "Explain your reasoning.",
    },
    {
      step_number: 3,
      layer: "human",
      title: "Step 3",
      evidence: [],
      analysis_prompt: "Draft an incident update.",
    },
  ],
};

function renderRunner(scenario: Scenario = baseScenario) {
  return render(<ChallengeRunner scenario={scenario} />);
}

describe("ChallengeRunner — footer button behavior (TC-10)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  test("Next button is disabled when no choice is selected (TC-10)", () => {
    renderRunner();
    const btn = screen.getByRole("button", { name: "Next" });
    expect(btn).toBeDisabled();
  });

  test("Next button enables when choice and analysis provided (TC-10)", () => {
    renderRunner();
    const btn = screen.getByRole("button", { name: "Next" });
    expect(btn).toBeDisabled();

    // Select a choice
    const choiceA = screen.getByText("Option A");
    fireEvent.click(choiceA);

    // Still disabled — analysis also required
    expect(btn).toBeDisabled();

    // Type analysis
    const textarea = document.querySelector("textarea");
    expect(textarea).not.toBeNull();
    if (textarea) {
      fireEvent.change(textarea, { target: { value: "some analysis" } });
    }

    expect(btn).not.toBeDisabled();
  });

  test("Next button enables when analysis is provided for analysis-only step (TC-10)", () => {
    renderRunner(baseScenario); // 3 steps

    // Step 1: select choice and type analysis
    fireEvent.click(screen.getByText("Option A"));
    const textarea1 = document.querySelector("textarea");
    expect(textarea1).not.toBeNull();
    if (textarea1) {
      fireEvent.change(textarea1, { target: { value: "some analysis" } });
    }
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 2: select choice and type analysis
    fireEvent.click(screen.getByText("Option A"));
    const textarea2 = document.querySelector("textarea");
    expect(textarea2).not.toBeNull();
    if (textarea2) {
      fireEvent.change(textarea2, { target: { value: "more analysis" } });
    }
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 3: analysis only (no choices), last step
    expect(screen.getByText("Draft an incident update.")).toBeInTheDocument();

    // Button says "Finish" on last step
    const finishBtn = screen.getByRole("button", { name: "Finish" });
    expect(finishBtn).toBeDisabled();

    // Type analysis to enable
    const textarea3 = document.querySelector("textarea");
    expect(textarea3).not.toBeNull();
    if (textarea3) {
      fireEvent.change(textarea3, { target: { value: "incident update" } });
    }

    // Now enabled
    expect(finishBtn).not.toBeDisabled();
  });

  test("button text changes to Finish on last step (TC-10)", () => {
    // Create a 1-step scenario (single step = last step, isComplete=true from start)
    const oneStepScenario: Scenario = {
      ...baseScenario,
      steps: [
        {
          step_number: 1,
          layer: "technical",
          title: "Final Step",
          evidence: [],
          choices: [{ id: "a", text: "Only Option", expected_score: 10 }],
          analysis_prompt: "Submit.",
        },
      ],
    };

    renderRunner(oneStepScenario);

    // Button says "Finish" immediately (isComplete=0>=0=true)
    const btn = screen.getByRole("button", { name: "Finish" });
    expect(btn).toBeDisabled();

    // Select choice and type analysis
    fireEvent.click(screen.getByText("Only Option"));
    const textarea = document.querySelector("textarea");
    if (textarea) {
      fireEvent.change(textarea, { target: { value: "analysis" } });
    }

    // Button still says "Finish" and is now enabled
    expect(btn.textContent).toBe("Finish");
    expect(btn).not.toBeDisabled();
  });

  test("Next button is disabled when choice is selected but analysis is empty (TC-16)", () => {
    renderRunner();

    // Select choice
    fireEvent.click(screen.getByText("Option A"));

    // Analysis is empty — button should stay disabled
    const btn = screen.getByRole("button", { name: "Next" });
    expect(btn).toBeDisabled();

    // Type analysis
    const textarea = document.querySelector("textarea");
    if (textarea) {
      fireEvent.change(textarea, { target: { value: "some analysis text" } });
    }

    // Now enabled
    expect(btn).not.toBeDisabled();
  });
});
