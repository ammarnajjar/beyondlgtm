import { z } from "zod";

const EvidenceItemSchema = z.object({
  type: z.enum(["metric", "log", "alert", "deployment", "chart", "note"]),
  title: z.string().min(1),
  content: z.string().min(1),
  timestamp: z.string().optional(),
  severity: z.enum(["info", "warning", "critical"]).optional(),
});

const ChoiceSchema = z.object({
  id: z.string(),
  text: z.string(),
  expected_score: z.number().optional(),
});

const AIEvaluationSchema = z.object({
  rubric: z.array(
    z.object({
      criterion: z.string(),
      weight: z.number(),
    })
  ),
  system_prompt: z.string(),
  temperature: z.number().optional(),
});

const StepSchema = z.object({
  step_number: z.number(),
  layer: z.enum(["technical", "architectural", "human"]),
  title: z.string().min(1),
  evidence: z.array(EvidenceItemSchema),
  choices: z.array(ChoiceSchema).optional(),
  analysis_prompt: z.string().optional(),
  ai_evaluation: AIEvaluationSchema.optional(),
});

const ScenarioSchema = z.object({
  title: z.string().min(1),
  category: z.string(),
  difficulty: z.enum(["junior", "mid", "senior"]),
  course: z.string(),
  level: z.number(),
  steps: z.array(StepSchema).min(1),
});

export function validateScenarios(): void {
  const fs = require("node:fs");
  const path = require("node:path");

  const scenariosDir = path.join(__dirname, "..", "scenarios");
  if (!fs.existsSync(scenariosDir)) {
    throw new Error(`scenarios directory not found at ${scenariosDir}`);
  }

  const files = fs.readdirSync(scenariosDir).filter((f: string) => f.endsWith(".json"));
  if (files.length === 0) {
    throw new Error("No JSON files found in scenarios/");
  }

  for (const file of files) {
    const filePath = path.join(scenariosDir, file);
    const raw = fs.readFileSync(filePath, "utf-8");
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      throw new Error(`Failed to parse ${file}: ${(err as Error).message}`);
    }
    const result = ScenarioSchema.safeParse(data);
    if (!result.success) {
      const errors = result.error.issues.map((e: z.ZodIssue) => `${e.path.join(".")}: ${e.message}`).join("; ");
      throw new Error(`Validation failed for ${file}: ${errors}`);
    }
    console.log(`Valid: ${file}`);
  }
}

// Run if invoked directly
if (import.meta.main) {
  validateScenarios();
}
