import { FeedbackDisplay } from "@/components/FeedbackDisplay";

interface FeedbackItem {
  score: number;
  text: string;
}

interface ChallengeResultsProps {
  scenario: { title: string };
  steps: { step_number: number; title: string }[];
  feedback: Record<number, FeedbackItem>;
  totalScore: number;
  maxScore: number;
  onRestart: () => void;
}

export function ChallengeResults({
  scenario,
  steps,
  feedback,
  totalScore,
  maxScore,
  onRestart,
}: ChallengeResultsProps): React.JSX.Element {
  const pct = Math.round((totalScore / maxScore) * 100);
  const barColor = pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="flex flex-col gap-6">
      {/* Results header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-zinc-800 dark:text-zinc-100">Challenge Complete</h2>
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
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${(totalScore / maxScore) * 100}%` }}
          />
        </div>
      </div>

      {/* Individual step scores */}
      <div className="flex flex-col gap-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Step Breakdown
        </h3>
        {steps.map((s, i) => (
          <FeedbackDisplay
            key={s.step_number}
            score={feedback[i]?.score ?? 0}
            text={feedback[i]?.text ?? ""}
            stepTitle={`${s.step_number}. ${s.title}`}
          />
        ))}
      </div>

      {/* Restart */}
      <div className="mt-2 text-center">
        <button
          type="button"
          onClick={onRestart}
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          Retry Challenge
        </button>
      </div>
    </div>
  );
}
