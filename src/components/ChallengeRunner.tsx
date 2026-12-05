"use client";

import { useCallback, useState } from "react";
import { AnalysisEditor } from "@/components/AnalysisEditor";
import { ChoiceSelector } from "@/components/ChoiceSelector";
import { EvidencePanel } from "@/components/EvidencePanel";
import { FeedbackDisplay } from "@/components/FeedbackDisplay";
import type { Scenario, Step } from "@/lib/scenario-types";

interface ChallengeRunnerProps {
  scenario: Scenario;
}

interface StepFeedback {
  score: number;
  text: string;
}

export function ChallengeRunner({ scenario }: ChallengeRunnerProps): React.JSX.Element {
  const totalSteps = scenario.steps.length;
  const [currentStep, setCurrentStep] = useState(0);
  const [choices, setChoices] = useState<Record<number, string | null>>({});
  const [analyses, setAnalyses] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);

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

  const computeAllFeedback = useCallback(
    (
      scenarioSteps: Step[],
      finalChoices: Record<number, string | null>,
      finalAnalyses: Record<number, string>,
    ): Record<number, StepFeedback> => {
      const allFeedbacks: Record<number, StepFeedback> = {};
      for (let i = 0; i < scenarioSteps.length; i++) {
        const s = scenarioSteps[i];
        const matchedChoice = s.choices?.find((c) => c.id === finalChoices[i]);
        const score = matchedChoice
          ? (matchedChoice.expected_score ?? 0)
          : (finalAnalyses[i] ?? "").trim().length > 0
            ? 10
            : 0;
        allFeedbacks[i] = {
          score,
          text: "Good analysis. Based on your assessment, you are on the right track.",
        };
      }
      return allFeedbacks;
    },
    [],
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
      // Last step: compute all feedback and show results page
      setShowResults(true);
      return;
    }

    setCurrentStep((prev) => prev + 1);
  }, [scenario.steps, currentStep, choices, analyses, isComplete]);

  const handleBack = useCallback(() => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  }, []);

  const handleRestart = useCallback(() => {
    setCurrentStep(0);
    setShowResults(false);
    setChoices({});
    setAnalyses({});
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

  if (showResults) {
    const allFeedbacks = computeAllFeedback(scenario.steps, choices, analyses);
    const totalScore = Object.values(allFeedbacks).reduce((sum, fb) => sum + fb.score, 0);
    const maxScore = totalSteps * 10;

    return (
      <div className="flex flex-col gap-6">
        {/* Results header */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-zinc-800 dark:text-zinc-100">
            Challenge Complete
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{scenario.title}</p>
        </div>

        {/* Total score */}
        <div className="rounded-xl border-2 border-zinc-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-6 text-center dark:border-zinc-700 dark:from-blue-950/40 dark:to-indigo-950/40">
          <p className="text-sm font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Total Score
          </p>
          <p className="mt-2 text-4xl font-extrabold text-zinc-800 dark:text-zinc-100">
            {totalScore}
            <span className="text-lg font-medium text-zinc-400"> / {maxScore}</span>
          </p>
          <div className="mx-auto mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className={`h-full rounded-full transition-all ${
                Math.round((totalScore / maxScore) * 100) >= 80
                  ? "bg-emerald-500"
                  : Math.round((totalScore / maxScore) * 100) >= 50
                    ? "bg-amber-500"
                    : "bg-red-500"
              }`}
              style={{ width: `${(totalScore / maxScore) * 100}%` }}
            />
          </div>
        </div>

        {/* Individual step scores */}
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Step Breakdown
          </h3>
          {scenario.steps.map((s, i) => (
            <FeedbackDisplay
              key={s.step_number}
              score={allFeedbacks[i]?.score ?? 0}
              text={allFeedbacks[i]?.text ?? ""}
              stepTitle={`${s.step_number}. ${s.title}`}
            />
          ))}
        </div>

        {/* Restart */}
        <div className="mt-2 text-center">
          <button
            type="button"
            onClick={handleRestart}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            Retry Challenge
          </button>
        </div>
      </div>
    );
  }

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
