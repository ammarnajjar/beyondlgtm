import { AnalysisEditor } from "@/components/AnalysisEditor";
import { ChoiceSelector } from "@/components/ChoiceSelector";
import { EvidencePanel } from "@/components/EvidencePanel";
import type { Choice } from "@/lib/scenario-types";

interface ChallengeStepViewProps {
  step: {
    title: string;
    layer: string;
    step_number: number;
    evidence: { type: string; title: string; content: string }[];
    choices?: Choice[];
    analysis_prompt?: string;
  };
  currentStep: number;
  choices: Record<number, string | null>;
  analyses: Record<number, string>;
  navDisabled: boolean;
  isComplete: boolean;
  isFirstStep: boolean;
  onSelectChoice: (id: string) => void;
  onAnalysisChange: (text: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function ChallengeStepView({
  step,
  currentStep,
  choices,
  analyses,
  navDisabled,
  isComplete,
  isFirstStep,
  onSelectChoice,
  onAnalysisChange,
  onBack,
  onNext,
}: ChallengeStepViewProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6">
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
            onSelect={onSelectChoice}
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
            onChange={onAnalysisChange}
          />
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between border-t border-zinc-200 pt-4 dark:border-zinc-700">
        <button
          type="button"
          onClick={onBack}
          disabled={isFirstStep}
          className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-600 disabled:pointer-events-none disabled:opacity-30 dark:hover:text-zinc-300"
        >
          Back
        </button>
        {(step.choices || step.analysis_prompt) && (
          <button
            type="button"
            onClick={onNext}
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
