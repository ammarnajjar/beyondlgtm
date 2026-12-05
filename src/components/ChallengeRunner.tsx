import { useCallback, useState } from "react";
import { ChallengeProgress } from "@/components/ChallengeProgress";
import { ChallengeResults } from "@/components/ChallengeResults";
import { ChallengeStepView } from "@/components/ChallengeStepView";
import type { Scenario, Step } from "@/lib/scenario-types";

function _hasText(value: string | undefined | null): boolean {
  return (value ?? "").trim().length > 0;
}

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
          : _hasText(finalAnalyses[i])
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
    const hasAnalysis = _hasText(analyses[currentStep]);

    if (step.choices && step.analysis_prompt) {
      if (!hasChoice || !hasAnalysis) return;
    } else if (!hasChoice && !hasAnalysis) {
      return;
    }

    if (isComplete) {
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
  const navDisabled = (() => {
    if (step.choices && step.analysis_prompt) {
      return !choices[currentStep] || !_hasText(analyses[currentStep]);
    }
    if (step.choices) {
      return !choices[currentStep];
    }
    return !_hasText(analyses[currentStep]);
  })();

  if (showResults) {
    const allFeedbacks = computeAllFeedback(scenario.steps, choices, analyses);
    const totalScore = Object.values(allFeedbacks).reduce((sum, fb) => sum + fb.score, 0);
    const maxScore = totalSteps * 10;

    return (
      <div className="mx-auto max-w-2xl">
        <ChallengeResults
          scenario={scenario}
          steps={scenario.steps}
          feedback={allFeedbacks}
          totalScore={totalScore}
          maxScore={maxScore}
          onRestart={handleRestart}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl flex flex-col gap-6">
      <ChallengeProgress
        step={step}
        currentStep={currentStep}
        totalSteps={totalSteps}
        steps={scenario.steps}
      />
      <ChallengeStepView
        step={step}
        currentStep={currentStep}
        choices={choices}
        analyses={analyses}
        navDisabled={navDisabled}
        isComplete={isComplete}
        isFirstStep={currentStep === 0}
        onSelectChoice={handleSelectChoice}
        onAnalysisChange={handleAnalysisChange}
        onBack={handleBack}
        onNext={handleNext}
      />
    </div>
  );
}
