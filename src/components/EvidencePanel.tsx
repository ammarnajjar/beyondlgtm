"use client";

import type { EvidenceItem } from "@/lib/scenario-types";

type Severity = "critical" | "warning" | "info";

const severityConfig: Record<Severity, { bar: string; bg: string; text: string }> = {
  critical: {
    bar: "bg-red-500",
    bg: "bg-red-50 dark:bg-red-950/30",
    text: "text-red-700 dark:text-red-400",
  },
  warning: {
    bar: "bg-amber-500",
    bg: "bg-amber-50 dark:bg-amber-950/30",
    text: "text-amber-700 dark:text-amber-400",
  },
  info: {
    bar: "bg-zinc-400",
    bg: "bg-zinc-50 dark:bg-zinc-800/50",
    text: "text-zinc-600 dark:text-zinc-400",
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
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${className}`}
    >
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
            className={`overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700`}
          >
            {/* Top accent bar */}
            <div className={`h-2 w-full ${config.bar}`} />

            {/* Card body with severity background */}
            <div className={config.bg}>
              {/* Header - type label left, badges/timestamp always right */}
              <div className="flex items-center justify-between px-3 pt-3 pb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider shrink-0 ${config.text}`}
                  >
                    {typeLabel}
                  </span>
                  <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {item.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.severity && item.severity !== "info" && (
                    <Badge className={config.text}>{item.severity}</Badge>
                  )}
                  {item.timestamp && (
                    <span className="text-[11px] text-zinc-400 tabular-nums">{item.timestamp}</span>
                  )}
                </div>
              </div>

              {/* Content */}
              <div className="px-3 pb-3 pt-0">{formatContent(item.content)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
