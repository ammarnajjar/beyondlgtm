"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const MAX_CHARS = 500;

interface AnalysisEditorProps {
  prompt: string;
  value: string;
  onChange: (text: string) => void;
  onSubmit?: () => void;
}

export function AnalysisEditor({
  prompt,
  value,
  onChange,
  onSubmit,
}: AnalysisEditorProps): React.JSX.Element {
  const [focused, setFocused] = useState(false);
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = e.target.value.slice(0, MAX_CHARS);
      onChange(next);
    },
    [onChange],
  );

  const isNearLimit = value.length >= 400;

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{prompt}</label>
      <Textarea
        value={value}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={prompt}
        rows={focused ? 6 : 4}
        className="resize-none font-mono text-sm leading-relaxed transition-[min-height]"
      />
      <div className="flex items-center justify-between">
        <span
          className={`text-xs tabular-nums ${isNearLimit ? "text-amber-500" : "text-zinc-400"}`}
        >
          {value.length} / {MAX_CHARS}
        </span>
        {onSubmit && (
          <Button
            onClick={onSubmit}
            disabled={!value.trim()}
            variant="default"
            className="min-w-16 bg-blue-600 text-white hover:bg-blue-700"
          >
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
