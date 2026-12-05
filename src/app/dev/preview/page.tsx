"use client";

import { useState } from "react";
import type { Choice, Scenario, Step } from "@/lib/scenario-types";

const SAMPLE_JSON: Scenario = {
  title: "The Production Regression",
  category: "incident_response",
  difficulty: "senior",
  course: "incident_response_fundamentals",
  level: 1,
  steps: [
    {
      step_number: 1,
      layer: "technical",
      title: "Identify the symptoms",
      evidence: [
        {
          type: "metric",
          title: "Error Rate",
          content: "12% (up from 0.2%)",
          severity: "critical",
        },
        {
          type: "metric",
          title: "P99 Latency",
          content: "2400ms (up from 180ms)",
          severity: "warning",
        },
        {
          type: "log",
          title: "Application Logs",
          content: "Error: database connection timeout at pool.js:142",
          severity: "critical",
        },
      ],
      choices: [
        { id: "a", text: "Check recent deployments for recent changes", expected_score: 3 },
        { id: "b", text: "Restart the application servers", expected_score: 1 },
        { id: "c", text: "Scale up the database instances", expected_score: 1 },
      ],
      analysis_prompt: "What do you think is happening?",
    },
  ],
};

const LAYER_COLORS: Record<string, { bg: string; text: string }> = {
  technical: { bg: "bg-blue-500/10", text: "text-blue-400" },
  architectural: { bg: "bg-purple-500/10", text: "text-purple-400" },
  human: { bg: "bg-amber-500/10", text: "text-amber-400" },
};

function EvidenceCard({
  item,
}: {
  item: { type: string; title: string; content: string; severity?: string };
}) {
  const severityBg =
    item.severity === "critical"
      ? "border-red-500/30 bg-red-500/5"
      : item.severity === "warning"
        ? "border-amber-500/30 bg-amber-500/5"
        : "border-zinc-700/50 bg-zinc-800/30";

  return (
    <div className={`rounded-lg border p-4 ${severityBg}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-mono uppercase text-zinc-500">[{item.type}]</span>
        <span className="text-sm font-semibold text-zinc-200">{item.title}</span>
      </div>
      <pre className="text-sm text-zinc-400 whitespace-pre-wrap font-mono">{item.content}</pre>
    </div>
  );
}

function ChoiceButton({
  choice,
  selected,
  onSelect,
}: {
  choice: { id: string; text: string; expected_score?: number };
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left rounded-lg border p-4 transition-all ${
        selected
          ? "border-blue-500 bg-blue-500/10 text-blue-300"
          : "border-zinc-700 bg-zinc-800/30 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800/50"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
            selected ? "border-blue-500 bg-blue-500/20" : "border-zinc-600 bg-zinc-800"
          }`}
        >
          {choice.id.toUpperCase()}
        </span>
        <span className="text-sm leading-relaxed">{choice.text}</span>
      </div>
    </button>
  );
}

function StepRenderer({ step }: { step: Step }) {
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState("");
  const colors = LAYER_COLORS[step.layer] || { bg: "bg-zinc-500/10", text: "text-zinc-400" };

  return (
    <div className="rounded-xl border border-zinc-700/50 bg-zinc-800/20 p-6 mb-6">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-xs font-mono text-zinc-500">Step {step.step_number}</span>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${colors.bg} ${colors.text} border-current`}
        >
          {step.layer.charAt(0).toUpperCase() + step.layer.slice(1)}
        </span>
      </div>
      <h3 className="text-lg font-semibold text-zinc-100 mb-6">{step.title}</h3>

      {step.evidence.length > 0 && (
        <>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Evidence
          </h4>
          <div className="grid gap-3 mb-6">
            {step.evidence.map((e, i) => (
              <EvidenceCard key={i} item={e} />
            ))}
          </div>
        </>
      )}

      {step.choices && step.choices.length > 0 && (
        <>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Your Action
          </h4>
          <div className="grid gap-3 mb-6">
            {step.choices.map((choice: Choice) => (
              <ChoiceButton
                key={choice.id}
                choice={choice}
                selected={selectedChoice === choice.id}
                onSelect={() => setSelectedChoice(choice.id)}
              />
            ))}
          </div>
        </>
      )}

      {step.analysis_prompt && (
        <>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Your Analysis
          </h4>
          <textarea
            value={analysis}
            onChange={(e) => setAnalysis(e.target.value)}
            placeholder={step.analysis_prompt}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-800/50 p-4 text-sm text-zinc-300 placeholder:text-zinc-600 resize-none h-28 focus:border-zinc-500 focus:outline-none"
          />
        </>
      )}

      <div className="flex justify-end mt-4">
        <button
          type="button"
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
        >
          Submit
        </button>
      </div>
    </div>
  );
}

export default function DevPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const [jsonInput, setJsonInput] = useState(JSON.stringify(SAMPLE_JSON, null, 2));
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRender = () => {
    try {
      const parsed = JSON.parse(jsonInput) as Scenario;
      if (!parsed.title || !parsed.steps || !Array.isArray(parsed.steps)) {
        throw new Error("Scenario must have 'title' and 'steps' array");
      }
      setScenario(parsed);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid JSON");
      setScenario(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur px-4 py-3 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="text-sm font-semibold text-zinc-200 hover:text-white">
              BeyondLGTM
            </a>
            <span className="text-xs font-mono rounded bg-zinc-800 px-2 py-0.5 text-zinc-500">
              DEV PREVIEW
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* JSON Input Panel */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Scenario JSON
            </label>
            <textarea
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setScenario(null);
                setError(null);
              }}
              className="w-full h-[600px] rounded-lg border border-zinc-700 bg-zinc-900 p-4 text-xs font-mono text-zinc-300 resize-none focus:border-zinc-500 focus:outline-none"
              spellCheck={false}
            />

            {error && (
              <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
                <p className="text-xs text-red-400">{error}</p>
              </div>
            )}

            <button
              type="button"
              onClick={handleRender}
              className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
            >
              Render Scenario
            </button>

            {scenario && (
              <div className="mt-4 space-y-1">
                <p className="text-sm font-medium text-zinc-200">{scenario.title}</p>
                <p className="text-xs text-zinc-500">
                  {scenario.category} · {scenario.difficulty}
                </p>
                <p className="text-xs text-zinc-500">
                  {scenario.steps.length} step{scenario.steps.length !== 1 ? "s" : ""}
                </p>
              </div>
            )}
          </div>

          {/* Preview Panel */}
          <div>
            {!scenario && !error && (
              <div className="flex flex-col items-center justify-center h-[600px] text-zinc-600">
                <svg
                  className="w-12 h-12 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-label="Document icon"
                >
                  <title>Document</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <p className="text-sm">Paste JSON and click "Render Scenario"</p>
              </div>
            )}

            {scenario && (
              <div>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-zinc-100">{scenario.title}</h1>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-sm text-zinc-500">{scenario.category}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-sm text-zinc-500">{scenario.difficulty}</span>
                  </div>
                </div>

                {scenario.steps.map((step) => (
                  <StepRenderer key={step.step_number} step={step} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
