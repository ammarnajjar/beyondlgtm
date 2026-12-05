interface ChallengeProgressProps {
  step: { title: string; layer: string; step_number: number };
  currentStep: number;
  totalSteps: number;
  steps: { step_number: number }[];
}

export function ChallengeProgress({
  step,
  currentStep,
  totalSteps,
  steps,
}: ChallengeProgressProps): React.JSX.Element {
  const progressText = `Step ${currentStep + 1} of ${totalSteps}`;

  return (
    <>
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
        {steps.map((s, i) => (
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
    </>
  );
}
