import { cleanup, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { FeedbackDisplay } from "@/components/FeedbackDisplay";

describe("FeedbackDisplay", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Render", () => {
    test("renders score label (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good job." />);
      expect(screen.getByText("Score")).toBeInTheDocument();
    });

    test("renders score value as X/10 (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good job." />);
      expect(screen.getByText("7/10")).toBeInTheDocument();
    });

    test("renders feedback text (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good analysis. Keep it up." />);
      expect(screen.getByText("Good analysis. Keep it up.")).toBeInTheDocument();
    });

    test("renders score bar (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const bar = document.querySelector("[class*='rounded-full'][class*='h-full']");
      expect(bar).toBeInTheDocument();
    });

    test("renders outer bar container (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const container = document.querySelector("[class*='overflow-hidden'][class*='h-2.5']");
      expect(container).toBeInTheDocument();
    });

    test("renders feedback card with border (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const card = document.querySelector("[class*='rounded-lg']");
      expect(card).toBeInTheDocument();
    });

    test("renders feedback card with padding (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const card = document.querySelector("[class*='p-4']");
      expect(card).toBeInTheDocument();
    });
  });

  describe("Score percentage", () => {
    test("score 10 renders 100% bar fill (TC-14)", () => {
      render(<FeedbackDisplay score={10} text="Perfect." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "100%" });
    });

    test("score 5 renders 50% bar fill (TC-14)", () => {
      render(<FeedbackDisplay score={5} text="Half." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "50%" });
    });

    test("score 0 renders 0% bar fill (TC-14)", () => {
      render(<FeedbackDisplay score={0} text="Empty." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "0%" });
    });

    test("score 3 renders 30% bar fill (TC-14)", () => {
      render(<FeedbackDisplay score={3} text="Low." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "30%" });
    });

    test("score 2 renders 20% bar fill (TC-14)", () => {
      render(<FeedbackDisplay score={2} text="Very low." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "20%" });
    });
  });

  describe("Color mapping", () => {
    test("score 10 renders emerald bar (TC-15)", () => {
      render(<FeedbackDisplay score={10} text="Perfect." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-emerald-500");
    });

    test("score 8 renders emerald bar (TC-15)", () => {
      render(<FeedbackDisplay score={8} text="Great." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-emerald-500");
    });

    test("score 7 renders amber bar (TC-15)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-amber-500");
    });

    test("score 5 renders amber bar (TC-15)", () => {
      render(<FeedbackDisplay score={5} text="Okay." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-amber-500");
    });

    test("score 4 renders red bar (TC-15)", () => {
      render(<FeedbackDisplay score={4} text="Low." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-red-500");
    });

    test("score 2 renders red bar (TC-15)", () => {
      render(<FeedbackDisplay score={2} text="Very low." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-red-500");
    });

    test("score 0 renders red bar (TC-15)", () => {
      render(<FeedbackDisplay score={0} text="None." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-red-500");
    });

    test("score 3 renders red bar (TC-15)", () => {
      render(<FeedbackDisplay score={3} text="Below threshold." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveClass("bg-red-500");
    });
  });

  describe("Edge cases", () => {
    test("score 10 rounds to 100% (TC-14)", () => {
      render(<FeedbackDisplay score={10} text="Perfect." />);
      expect(screen.getByText("10/10")).toBeInTheDocument();
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "100%" });
    });

    test("score 1 rounds to 10% (TC-14)", () => {
      render(<FeedbackDisplay score={1} text="Almost nothing." />);
      const bar = document.querySelector("[class*='h-full'][class*='rounded-full']");
      expect(bar).toHaveStyle({ width: "10%" });
    });

    test("text is displayed as paragraph (TC-14)", () => {
      render(<FeedbackDisplay score={5} text="Feedback text here." />);
      const p = document.querySelector("p");
      expect(p?.textContent).toBe("Feedback text here.");
    });
  });

  describe("Styling", () => {
    test("score has medium font weight (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      expect(screen.getByText("Score")).toHaveClass("font-medium");
    });

    test("score value has bold font weight (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      expect(screen.getByText("7/10")).toHaveClass("font-bold");
    });

    test("feedback text has relaxed line height (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const p = document.querySelector("p");
      expect(p).toHaveClass("leading-relaxed");
    });

    test("score label has zinc text color (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      expect(screen.getByText("Score")).toHaveClass("text-zinc-500");
    });

    test("score value has zinc-700 text color (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      expect(screen.getByText("7/10")).toHaveClass("text-zinc-700");
    });

    test("outer bar has zinc background (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const container = document.querySelector("[class*='overflow-hidden']");
      expect(container).toHaveClass("bg-zinc-200");
    });

    test("feedback card has zinc-50 background (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const card = document.querySelector("[class*='rounded-lg']");
      expect(card).toHaveClass("bg-zinc-50");
    });

    test("feedback card has zinc border (TC-14)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const card = document.querySelector("[class*='rounded-lg']");
      expect(card).toHaveClass("border-zinc-200");
    });
  });

  describe("Dark mode", () => {
    test("outer bar has dark background variant (TC-25)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const container = document.querySelector("[class*='overflow-hidden']");
      expect(container).toHaveClass("dark:bg-zinc-700");
    });

    test("card has dark background variant (TC-25)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const card = document.querySelector("[class*='rounded-lg']");
      expect(card).toHaveClass("dark:bg-zinc-800/50");
    });

    test("card has dark border variant (TC-25)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const card = document.querySelector("[class*='rounded-lg']");
      expect(card).toHaveClass("dark:border-zinc-700");
    });

    test("score value has dark text color (TC-25)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      expect(screen.getByText("7/10")).toHaveClass("dark:text-zinc-200");
    });

    test("feedback text has dark text color (TC-25)", () => {
      render(<FeedbackDisplay score={7} text="Good." />);
      const p = document.querySelector("p");
      expect(p).toHaveClass("dark:text-zinc-400");
    });
  });
});
