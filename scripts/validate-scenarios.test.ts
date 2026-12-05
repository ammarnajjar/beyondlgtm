import { afterEach, describe, expect, test } from "bun:test";
import { validateScenarios } from "./validate-scenarios";
import fs from "node:fs";
import path from "node:path";

function scenarioPath(): string {
  return path.join(__dirname, "..", "scenarios");
}

function writeTestScenario(data: unknown): void {
  const testFile = path.join(scenarioPath(), "000-test-invalid.json");
  fs.writeFileSync(testFile, JSON.stringify(data));
}

function removeTestScenario(): void {
  const testFile = path.join(scenarioPath(), "000-test-invalid.json");
  if (fs.existsSync(testFile)) {
    fs.unlinkSync(testFile);
  }
}

describe("validateScenarios", () => {
  afterEach(() => {
    removeTestScenario();
  });

  test("loads valid scenario without throwing", () => {
    expect(() => validateScenarios()).not.toThrow();
  });

  test("throws on missing title", () => {
    writeTestScenario({
      category: "test",
      difficulty: "mid" as const,
      course: "test",
      level: 1,
      steps: [{ step_number: 1, layer: "technical", title: "Test", evidence: [] }],
    });
    expect(() => validateScenarios()).toThrow();
  });

  test("throws on invalid layer", () => {
    writeTestScenario({
      title: "Test",
      category: "test",
      difficulty: "mid" as const,
      course: "test",
      level: 1,
      steps: [{ step_number: 1, layer: "invalid_layer" as unknown as "technical", title: "Test", evidence: [] }],
    });
    expect(() => validateScenarios()).toThrow();
  });

  test("throws on missing steps array", () => {
    writeTestScenario({
      title: "Test",
      category: "test",
      difficulty: "mid" as const,
      course: "test",
      level: 1,
    });
    expect(() => validateScenarios()).toThrow();
  });
});
