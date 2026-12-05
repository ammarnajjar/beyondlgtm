"use client";

import type { EvidenceItem } from "@/lib/scenario-types";

type Severity = "critical" | "warning" | "info";

const severityConfig: Record<Severity, { bg: string; text: string; border: string; dot: string }> =
  {
    critical: {
      bg: "bg-red-50 dark:bg-red-950/10",
      text: "text-red-700 dark:text-red-400",
      border: "border-l-red-500",
      dot: "bg-red-500",
    },
    warning: {
      bg: "bg-amber-50 dark:bg-amber-950/10",
      text: "text-amber-700 dark:text-amber-400",
      border: "border-l-amber-500",
      dot: "bg-amber-500",
    },
    info: {
      bg: "bg-zinc-50 dark:bg-zinc-800/50",
      text: "text-zinc-600 dark:text-zinc-400",
      border: "border-l-zinc-400",
      dot: "bg-zinc-400",
    },
  };

const evidenceTypeLabel: Record<EvidenceItem["type"], string> = {
  metric: "METRIC",
  log: "LOG",
  alert: "ALERT",
  deployment: "DEPLOY",
  chart: "CHART",
  note: "NOTE",
  default: "DATA",
};

function formatContent(content: string): React.ReactNode {
  const lines = content.split("\n");
  if (lines.length <= 1) {
    return (
      <span className="font-mono text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        {content}
      </span>
    );
  }
  return (
    <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      {lines.map((line, i) => (
        <span key={i}>
          {line}
          <br />
        </span>
      ))}
    </pre>
  );
}

function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
      {children}
    </span>
  );
}

export function EvidencePanel({ evidence }: { evidence: EvidenceItem[] }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3">
      {evidence.map((item, index) => {
        const severity = (item.severity as Severity) ?? "info";
        const config = severityConfig[severity];
        const typeLabel = evidenceTypeLabel[item.type] ?? evidenceTypeLabel.default;

        return (
          <div
            key={`${item.type}-${index}`}
            className={`overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900/60`}
          >
            {/* Accent bar */}
            <div className={`h-1 w-full ${config.border}`} />

            {/* Header row - fixed layout */}
            <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold uppercase tracking-wider ${config.text}`}>
                  {typeLabel}
                </span>
                <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {item.severity && item.severity !== "info" && (
                  <Badge className={config.text}>{item.severity}</Badge>
                )}
                {item.timestamp && (
                  <span className="text-[11px] text-zinc-400 tabular-nums">{item.timestamp}</span>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="px-3 pb-2.5 pt-0">{formatContent(item.content)}</div>
          </div>
        );
      })}
    </div>
  );
}
