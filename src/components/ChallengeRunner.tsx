"use client";

import { useCallback, useState } from "react";
import { AnalysisEditor } from "@/components/AnalysisEditor";
import { ChoiceSelector } from "@/components/ChoiceSelector";
import { EvidencePanel } from "@/components/EvidencePanel";
import { FeedbackDisplay } from "@/components/FeedbackDisplay";
import type { Scenario } from "@/lib/scenario-types";

interface ChallengeRunnerProps {
  scenario: Scenario;
}

export function ChallengeRunner({ scenario }: ChallengeRunnerProps): React.JSX.Element {
  const totalSteps = scenario.steps.length;
  const [currentStep, setCurrentStep] = useState(0);
  const [choices, setChoices] = useState<Record<number, string | null>>({});
  const [analyses, setAnalyses] = useState<Record<number, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<number, { score: number; text: string }>>({});

  const isComplete = currentStep >= totalSteps - 1;

  const handleSelectChoice = useCallback(
    (id: string) => {
      setChoices((prev) => ({ ...prev, [currentStep]: id }));
    },
    [currentStep],
  );

  const handleAnalysisChange = useCallback(
    (text: string) => {
      setAnalyses((prev) => ({ ...prev, [currentStep]: text }));
    },
    [currentStep],
  );

  const handleNext = useCallback(() => {
    const step = scenario.steps[currentStep];
    const hasChoice = step.choices && choices[currentStep] !== null;
    const hasAnalysis = (analyses[currentStep] ?? "").trim().length > 0;

    if (step.choices && step.analysis_prompt) {
      if (!hasChoice || !hasAnalysis) return;
    } else if (!hasChoice && !hasAnalysis) {
      return;
    }

    if (isComplete) {
      // Last step: compute feedback for all completed steps at once
      const allFeedbacks: Record<number, { score: number; text: string }> = {};
      for (let i = 0; i <= currentStep; i++) {
        const s = scenario.steps[i];
        const matchedChoice = s.choices?.find((c) => c.id === choices[i]);
        const score = matchedChoice
          ? (matchedChoice.expected_score ?? 0)
          : (analyses[i] ?? "").trim().length > 0
            ? 10
            : 0;
        allFeedbacks[i] = {
          score,
          text: "Good analysis. Based on your assessment, you are on the right track.",
        };
      }
      setFeedbacks(allFeedbacks);
      return;
    }

    setCurrentStep((prev) => prev + 1);
  }, [scenario.steps, currentStep, choices, analyses, isComplete]);

  const handleBack = useCallback(() => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  }, []);

  const step = scenario.steps[currentStep];
  const progressText = `Step ${currentStep + 1} of ${totalSteps}`;
  const navDisabled = (() => {
    if (step.choices && step.analysis_prompt) {
      return !choices[currentStep] || !(analyses[currentStep] ?? "").trim().length;
    }
    if (step.choices) {
      return !choices[currentStep];
    }
    return !(analyses[currentStep] ?? "").trim().length;
  })();

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">{step.title}</h2>
          <p className="text-xs uppercase tracking-wider text-zinc-400">{step.layer}</p>
        </div>
        <span className="text-xs font-medium text-zinc-400">{progressText}</span>
      </div>

      {/* Step dots */}
      <ul className="flex gap-2" aria-label="Step progress">
        {scenario.steps.map((s, i) => (
          <li
            key={s.step_number}
            className={`size-2.5 rounded-full transition-all ${
              i < currentStep
                ? "bg-blue-500"
                : i === currentStep
                  ? "bg-blue-500 ring-2 ring-blue-500/30"
                  : "bg-zinc-300 dark:bg-zinc-600"
            }`}
          />
        ))}
      </ul>

      {/* Evidence */}
      {step.evidence.length > 0 && <EvidencePanel evidence={step.evidence} />}

      {/* Interactive step */}
      {step.choices && step.choices.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            What do you do?
          </span>
          <ChoiceSelector
            choices={step.choices}
            selectedId={choices[currentStep]}
            onSelect={handleSelectChoice}
          />
        </div>
      )}

      {/* Analysis */}
      {step.analysis_prompt && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Analysis</span>
          <AnalysisEditor
            prompt={step.analysis_prompt}
            value={analyses[currentStep] ?? ""}
            onChange={handleAnalysisChange}
          />
        </div>
      )}

      {/* Feedback for completed steps */}
      {Object.entries(feedbacks).map(([stepIdx, fb]) => (
        <FeedbackDisplay key={Number(stepIdx)} score={fb.score} text={fb.text} />
      ))}

      {/* Navigation */}
      <div className="flex items-center justify-between border-t border-zinc-200 pt-4 dark:border-zinc-700">
        <button
          type="button"
          onClick={handleBack}
          disabled={currentStep === 0}
          className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-600 disabled:pointer-events-none disabled:opacity-30 dark:hover:text-zinc-300"
        >
          Back
        </button>
        {(step.choices || step.analysis_prompt) && (
          <button
            type="button"
            onClick={handleNext}
            disabled={navDisabled}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:pointer-events-none disabled:opacity-50"
          >
            {isComplete ? "Finish" : "Next"}
          </button>
        )}
      </div>
    </div>
  );
}
