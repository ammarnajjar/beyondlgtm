"use client";

import { Button } from "@/components/ui/button";
import type { Choice } from "@/lib/scenario-types";

interface ChoiceSelectorProps {
  choices: Choice[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSubmit?: () => void;
}

export function ChoiceSelector({
  choices,
  selectedId,
  onSelect,
  onSubmit,
}: ChoiceSelectorProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      {choices.map((choice) => {
        const isSelected = selectedId === choice.id;
        return (
          <button
            key={choice.id}
            type="button"
            onClick={() => onSelect(choice.id)}
            className={`rounded-lg border p-3 text-left text-sm transition-all focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
              isSelected
                ? "border-blue-500 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
            }`}
          >
            <span className="flex items-center gap-3">
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 text-xs font-medium transition-all ${
                  isSelected
                    ? "border-blue-500 bg-blue-500 text-white"
                    : "border-zinc-300 text-zinc-400 dark:border-zinc-600"
                }`}
              >
                {isSelected ? "\u2713" : choice.id.toUpperCase()}
              </span>
              <span>{choice.text}</span>
            </span>
          </button>
        );
      })}
      <div className="mt-2 flex justify-end">
        <Button
          onClick={() => onSubmit?.()}
          disabled={!selectedId}
          className="bg-blue-600 text-white hover:bg-blue-700"
        >
          {onSubmit ? "Submit" : "Next"}
        </Button>
      </div>
    </div>
  );
}
