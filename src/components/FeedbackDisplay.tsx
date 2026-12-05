"use client";

interface FeedbackDisplayProps {
  score: number;
  text: string;
  stepTitle?: string;
}

export function FeedbackDisplay({
  score,
  text,
  stepTitle,
}: FeedbackDisplayProps): React.JSX.Element {
  const percentage = Math.min(100, Math.max(0, Math.round((score / 10) * 100)));
  const colorClass =
    percentage >= 80 ? "bg-emerald-500" : percentage >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-800/50">
      {stepTitle && (
        <h4 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-200">{stepTitle}</h4>
      )}
      <div className="mb-3 flex items-center gap-3">
        <span className="text-sm font-medium text-zinc-500">Score</span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
          <div
            className={`h-full rounded-full transition-all ${colorClass}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{score}/10</span>
      </div>
      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{text}</p>
    </div>
  );
}
