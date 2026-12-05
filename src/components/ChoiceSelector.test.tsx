import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { ChoiceSelector } from "@/components/ChoiceSelector";
import type { Choice } from "@/lib/scenario-types";

const choices: Choice[] = [
  { id: "a", text: "Option A", expected_score: 10 },
  { id: "b", text: "Option B", expected_score: 2 },
  { id: "c", text: "Option C", expected_score: 3 },
];

describe("ChoiceSelector", () => {
  beforeEach(() => {
    cleanup();
  });

  describe("Render", () => {
    test("renders all choice buttons (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      expect(screen.getByText("Option A")).toBeInTheDocument();
      expect(screen.getByText("Option B")).toBeInTheDocument();
      expect(screen.getByText("Option C")).toBeInTheDocument();
    });

    test("each choice has a radio circle with letter label (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      // 3 choice buttons only (no Submit/Next button)
      const buttons = screen.getAllByRole("button");
      expect(buttons).toHaveLength(3);
      // Check letter labels are shown (A, B, C)
      expect(screen.getByText("A")).toBeInTheDocument();
      expect(screen.getByText("B")).toBeInTheDocument();
      expect(screen.getByText("C")).toBeInTheDocument();
    });
  });

  describe("Selection", () => {
    test("initially no selection is highlighted (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      buttons.forEach((btn) => {
        expect(btn).not.toHaveClass("border-blue-500");
      });
    });

    test("clicking choice selects it (TC-9)", async () => {
      const onSelect = vi.fn();
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={onSelect} />);

      fireEvent.click(screen.getByText("Option B"));
      expect(onSelect).toHaveBeenCalledWith("b");
    });

    test("selected choice has blue border styling (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      const selectedBtn = buttons.find((btn) =>
        btn.getAttribute("class")?.includes("border-blue-500"),
      );
      expect(selectedBtn).toBeInTheDocument();
      expect(selectedBtn).toHaveClass("bg-blue-50");
    });

    test("changing selection moves highlight from old to new (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId="b" onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      const selectedBtn = buttons.find((btn) =>
        btn.getAttribute("class")?.includes("border-blue-500"),
      );
      // Second choice (id=b) should be selected
      expect(selectedBtn).toBeDefined();
      expect(selectedBtn?.textContent).toContain("Option B");
    });

    test("unselected choice has neutral styling (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      expect(buttons[1]).toHaveClass("border-zinc-200");
    });

    test("unselected choice has hover state (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      expect(buttons[1]).toHaveClass("hover:border-zinc-300");
    });
  });

  describe("Callback", () => {
    test("onSelect is called with choice id (TC-9)", async () => {
      const onSelect = vi.fn();
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={onSelect} />);

      fireEvent.click(screen.getByText("Option C"));
      expect(onSelect).toHaveBeenCalledWith("c");
    });
  });

  describe("Styling", () => {
    test("choice buttons have rounded corners", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      for (const btn of buttons) {
        expect(btn).toHaveClass("rounded-lg");
      }
    });

    test("choice buttons have left-aligned text (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      for (const btn of buttons) {
        expect(btn).toHaveClass("text-left");
      }
    });

    test("choice buttons have padding", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      for (const btn of buttons) {
        expect(btn).toHaveClass("p-3");
      }
    });

    test("letter label has circular styling", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const labels = document.querySelectorAll("[class*='rounded-full']");
      expect(labels.length).toBe(3);
    });

    test("text size is small on choices (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      for (const btn of buttons) {
        expect(btn).toHaveClass("text-sm");
      }
    });

    test("selected option has checkmark symbol (✓) (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId="b" onSelect={() => {}} />);
      const selectedBtn = screen.getAllByRole("button")[1];
      expect(selectedBtn.textContent).toContain("✓");
    });

    test("unselected option shows letter instead of checkmark (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} />);
      const unselectedBtn = screen.getAllByRole("button")[2];
      expect(unselectedBtn.textContent).toContain("C");
      expect(unselectedBtn.textContent).not.toContain("✓");
    });
  });

  describe("Dark mode", () => {
    test("unselected choice has dark background variant (TC-25)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      expect(buttons[0]).toHaveClass("dark:bg-zinc-800/50");
    });

    test("unselected choice has dark border (TC-25)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      expect(buttons[0]).toHaveClass("dark:border-zinc-700");
    });

    test("selected choice has dark blue background (TC-25)", () => {
      render(<ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      expect(buttons[0]).toHaveClass("dark:bg-blue-950/40");
      expect(buttons[0]).toHaveClass("dark:text-blue-200");
    });
  });
});
