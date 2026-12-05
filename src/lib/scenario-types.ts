/** Type definitions for scenario JSON files. Used by both the scenario loader and the dev preview. */

export interface EvidenceItem {
  type: "metric" | "log" | "alert" | "deployment" | "chart" | "note";
  title: string;
  content: string;
  timestamp?: string;
  severity?: "info" | "warning" | "critical";
}

export interface Choice {
  id: string;
  text: string;
  expected_score?: number;
}

export interface AIEvaluation {
  rubric: {
    criterion: string;
    weight: number;
  }[];
  system_prompt: string;
  temperature?: number;
}

export interface Step {
  step_number: number;
  layer: "technical" | "architectural" | "human";
  title: string;
  evidence: EvidenceItem[];
  choices?: Choice[];
  analysis_prompt?: string;
  ai_evaluation?: AIEvaluation;
}

export interface Scenario {
  title: string;
  category: string;
  difficulty: "junior" | "mid" | "senior";
  course: string;
  level: number;
  steps: Step[];
}
