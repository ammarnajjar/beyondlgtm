"use client";

import type { EvidenceItem } from "@/lib/scenario-types";

type Severity = "critical" | "warning" | "info";
const severityColors: Record<Severity, string> = {
  critical: "border-red-500/60 bg-red-950/30 dark:bg-red-950/20",
  warning: "border-amber-500/60 bg-amber-950/20 dark:bg-amber-950/10",
  info: "border-blue-500/40 bg-blue-950/10 dark:bg-blue-950/5",
};

function evidenceTypeIcon(type: EvidenceItem["type"]): string {
  switch (type) {
    case "metric":
      return "📊";
    case "log":
      return "📋";
    case "alert":
      return "🔔";
    case "deployment":
      return "🚀";
    case "chart":
      return "📈";
    case "note":
      return "📝";
    default:
      return "📄";
  }
}

function formatContent(content: string): React.ReactNode {
  const lines = content.split("\n");
  if (lines.length <= 1) {
    return <span className="font-mono text-sm leading-relaxed">{content}</span>;
  }
  return (
    <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
      {lines.map((line, i) => (
        <span key={i}>
          {line}
          <br />
        </span>
      ))}
    </pre>
  );
}

export function EvidencePanel({ evidence }: { evidence: EvidenceItem[] }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3">
      {evidence.map((item, index) => (
        <div
          key={`${item.type}-${index}`}
          className={`rounded-lg border p-3 ${severityColors[(item.severity as Severity) ?? "info"]}`}
        >
          <div className="mb-1.5 flex items-center gap-2">
            <span className="text-sm" role="img" aria-label={item.type}>
              {evidenceTypeIcon(item.type)}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {item.type}
            </span>
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              {item.title}
            </span>
            {item.severity && item.severity !== "info" && (
              <span
                className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  item.severity === "critical"
                    ? "bg-red-500/20 text-red-400"
                    : "bg-amber-500/20 text-amber-400"
                }`}
              >
                {item.severity}
              </span>
            )}
            {item.timestamp && (
              <span className="ml-auto text-[11px] text-zinc-400">{item.timestamp}</span>
            )}
          </div>
          <div className="text-zinc-700 dark:text-zinc-300">{formatContent(item.content)}</div>
        </div>
      ))}
    </div>
  );
}
