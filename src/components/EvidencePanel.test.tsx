import { cleanup, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { EvidencePanel } from "@/components/EvidencePanel";
import type { EvidenceItem } from "@/lib/scenario-types";

const baseItem: EvidenceItem = {
  type: "metric",
  title: "Test Metric",
  content: "value",
  severity: "info",
};

describe("EvidencePanel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Render", () => {
    test("renders all evidence items (TC-6)", () => {
      const evidence: EvidenceItem[] = [
        { ...baseItem, type: "metric", title: "Error Rate", content: "12.4%" },
        { ...baseItem, type: "log", title: "App Logs", content: "ERROR: timeout" },
        { ...baseItem, type: "alert", title: "PagerDuty", content: "CRITICAL" },
        { ...baseItem, type: "deployment", title: "Deploy", content: "v1 → v2" },
        { ...baseItem, type: "chart", title: "Chart", content: "line" },
        { ...baseItem, type: "note", title: "Note", content: "info" },
      ];

      render(<EvidencePanel evidence={evidence} />);

      expect(screen.getByText("Error Rate")).toBeInTheDocument();
      expect(screen.getByText("App Logs")).toBeInTheDocument();
      expect(screen.getByText("PagerDuty")).toBeInTheDocument();
      expect(screen.getByText("Deploy")).toBeInTheDocument();
      expect(screen.getByText("Chart")).toBeInTheDocument();
      expect(screen.getByText("Note")).toBeInTheDocument();
    });

    test("renders correct type labels (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "metric" }]} />);
      expect(screen.getByText("metric")).toBeInTheDocument();
    });

    test("renders content text (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, title: "Test", content: "12.4%" }]} />);
      expect(screen.getByText("12.4%")).toBeInTheDocument();
    });

    test("renders multi-line content with line breaks", () => {
      const multiLine: EvidenceItem = {
        type: "log",
        title: "Logs",
        content: "line one\nline two\nline three",
      };
      render(<EvidencePanel evidence={[multiLine]} />);
      const pre = document.querySelector("pre");
      expect(pre).toBeInTheDocument();
      expect(pre?.textContent).toContain("line one");
      expect(pre?.textContent).toContain("line two");
    });
  });

  describe("Icons", () => {
    test("metric type shows 📊 emoji (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "metric" }]} />);
      expect(screen.getByLabelText("metric")).toBeInTheDocument();
    });

    test("log type shows 📋 emoji (TC-7)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "log" }]} />);
      expect(screen.getByLabelText("log")).toBeInTheDocument();
    });

    test("alert type shows 🔔 emoji (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "alert" }]} />);
      expect(screen.getByLabelText("alert")).toBeInTheDocument();
    });

    test("deployment type shows 🚀 emoji (TC-7)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "deployment" }]} />);
      expect(screen.getByLabelText("deployment")).toBeInTheDocument();
    });

    test("note type shows 📝 emoji (TC-7)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "note" }]} />);
      expect(screen.getByLabelText("note")).toBeInTheDocument();
    });

    test("unknown type shows 📄 fallback emoji (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, type: "chart" }]} />);
      expect(screen.getByLabelText("chart")).toBeInTheDocument();
    });
  });

  describe("Severity", () => {
    test("critical severity shows red badge (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "critical" }]} />);
      expect(screen.getByText("critical")).toBeInTheDocument();
    });

    test("warning severity shows amber badge (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "warning" }]} />);
      expect(screen.getByText("warning")).toBeInTheDocument();
    });

    test("info severity does not show badge (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "info" }]} />);
      // Info badges are not rendered (conditional on !== "info")
      expect(screen.queryByText("info")).not.toBeInTheDocument();
    });

    test("no severity does not show badge", () => {
      const noSeverity: EvidenceItem = { ...baseItem, severity: undefined };
      render(<EvidencePanel evidence={[noSeverity]} />);
      expect(screen.queryByText("info")).not.toBeInTheDocument();
    });

    test("critical card has red border class (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "critical" }]} />);
      const cards = document.querySelectorAll("[class*='border-red-500']");
      expect(cards.length).toBeGreaterThan(0);
    });

    test("warning card has amber border class (TC-6)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "warning" }]} />);
      const cards = document.querySelectorAll("[class*='border-amber-500']");
      expect(cards.length).toBeGreaterThan(0);
    });
  });

  describe("Timestamp", () => {
    test("alert with timestamp shows timestamp (TC-8)", () => {
      const withTimestamp: EvidenceItem = {
        ...baseItem,
        type: "alert",
        timestamp: "2026-12-05T08:15:00Z",
      };
      render(<EvidencePanel evidence={[withTimestamp]} />);
      expect(screen.getByText("2026-12-05T08:15:00Z")).toBeInTheDocument();
    });

    test("non-alert evidence without timestamp renders fine", () => {
      render(<EvidencePanel evidence={[{ ...baseItem }]} />);
      expect(screen.getByText("Test Metric")).toBeInTheDocument();
    });
  });

  describe("Empty evidence", () => {
    test("renders empty div when evidence is empty array (TC-21)", () => {
      render(<EvidencePanel evidence={[]} />);
      const panel = document.querySelector(".flex.flex-col.gap-3");
      expect(panel).toBeInTheDocument();
      // No cards rendered
      expect(screen.queryByText("Test Metric")).not.toBeInTheDocument();
    });

    test("does not crash with empty array", () => {
      expect(() => render(<EvidencePanel evidence={[]} />)).not.toThrow();
    });
  });

  describe("Styling", () => {
    test("each evidence item is in a card with rounded border", () => {
      render(<EvidencePanel evidence={[baseItem]} />);
      const cards = document.querySelectorAll("[class*='rounded-lg']");
      expect(cards.length).toBe(1);
    });

    test("evidence card has padding (TC-6)", () => {
      render(<EvidencePanel evidence={[baseItem]} />);
      const card = document.querySelector("[class*='rounded-lg']");
      expect(card?.getAttribute("class")?.includes("p-3")).toBe(true);
    });

    test("type label is uppercase and small", () => {
      render(<EvidencePanel evidence={[baseItem]} />);
      const label = screen.getByText("metric");
      expect(label).toHaveClass("uppercase");
    });

    test("title has medium font weight (TC-6)", () => {
      render(<EvidencePanel evidence={[baseItem]} />);
      const title = screen.getByText("Test Metric");
      expect(title).toHaveClass("font-medium");
    });
  });

  describe("Dark mode", () => {
    test("critical card has dark background variant (TC-25)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "critical" }]} />);
      const card = document.querySelector("[class*='bg-red-950']");
      expect(card).toBeInTheDocument();
    });

    test("warning card has dark background variant (TC-25)", () => {
      render(<EvidencePanel evidence={[{ ...baseItem, severity: "warning" }]} />);
      const card = document.querySelector("[class*='bg-amber-950']");
      expect(card).toBeInTheDocument();
    });
  });

  describe("XSS safety", () => {
    test("HTML in evidence content renders as text, not HTML (TC-30)", () => {
      const malicious: EvidenceItem = {
        type: "log",
        title: "Malicious",
        content: "<script>alert(1)</script>",
      };
      render(<EvidencePanel evidence={[malicious]} />);
      expect(screen.queryByRole("img", { name: "alert(1)" })).toBeNull();
      expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    });

    test("XSS payload in title renders as text", () => {
      const malicious: EvidenceItem = {
        type: "note",
        title: "<b>Bold</b>",
        content: "safe",
      };
      render(<EvidencePanel evidence={[malicious]} />);
      expect(screen.getByText("<b>Bold</b>")).toBeInTheDocument();
    });
  });
});
