import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    vi.restoreAllMocks();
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
      // 3 choice buttons + 1 Submit button = 4 total buttons
      const buttons = screen.getAllByRole("button");
      expect(buttons).toHaveLength(4);
      // Check letter labels are shown (A, B, C)
      expect(screen.getByText("A")).toBeInTheDocument();
      expect(screen.getByText("B")).toBeInTheDocument();
      expect(screen.getByText("C")).toBeInTheDocument();
    });

    test("renders Submit button when onSubmit is provided (TC-10)", () => {
      render(
        <ChoiceSelector
          choices={choices}
          selectedId={null}
          onSelect={() => {}}
          onSubmit={() => {}}
        />,
      );
      expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
    });

    test("renders Next button when onSubmit is not provided (TC-10)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      // Without onSubmit, the button shows "Next" instead of "Submit"
      expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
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

  describe("Disabled state", () => {
    test("Submit button is disabled when no selection (TC-10)", () => {
      render(
        <ChoiceSelector
          choices={choices}
          selectedId={null}
          onSelect={() => {}}
          onSubmit={() => {}}
        />,
      );
      expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    });

    test("Submit button is enabled when selection is made (TC-10)", () => {
      render(
        <ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} onSubmit={() => {}} />,
      );
      expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
    });

    test("Submit button has correct text color (TC-10)", () => {
      render(
        <ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} onSubmit={() => {}} />,
      );
      const btn = screen.getByRole("button", { name: "Submit" });
      expect(btn).toHaveClass("text-white");
      expect(btn).toHaveClass("bg-blue-600");
    });
  });

  describe("Callback", () => {
    test("onSelect is called with choice id (TC-9)", async () => {
      const onSelect = vi.fn();
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={onSelect} />);

      fireEvent.click(screen.getByText("Option C"));
      expect(onSelect).toHaveBeenCalledWith("c");
    });

    test("onSubmit is called when Submit is clicked (TC-10)", async () => {
      const onSubmit = vi.fn();
      render(
        <ChoiceSelector choices={choices} selectedId="a" onSelect={() => {}} onSubmit={onSubmit} />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Submit" }));
      expect(onSubmit).toHaveBeenCalled();
    });

    test("onSubmit is not called when Submit is disabled (TC-10)", async () => {
      const onSubmit = vi.fn();
      render(
        <ChoiceSelector
          choices={choices}
          selectedId={null}
          onSelect={() => {}}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Submit" }));
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe("Styling", () => {
    test("choice buttons have rounded corners", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      buttons.forEach((btn) => expect(btn).toHaveClass("rounded-lg"));
    });

    test("choice buttons have left-aligned text (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      // Only choice buttons have text-left (not the Submit/Next Button component)
      const choiceButtons = buttons.filter((btn) =>
        btn.getAttribute("class")?.includes("border-zinc-200"),
      );
      choiceButtons.forEach((btn) => expect(btn).toHaveClass("text-left"));
    });

    test("choice buttons have padding", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      // Only choice buttons have p-3 (not the Submit/Next Button component)
      const choiceButtons = buttons.filter((btn) =>
        btn.getAttribute("class")?.includes("border-zinc-200"),
      );
      choiceButtons.forEach((btn) => expect(btn).toHaveClass("p-3"));
    });

    test("letter label has circular styling", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const labels = document.querySelectorAll("[class*='rounded-full']");
      expect(labels.length).toBe(3);
    });

    test("text size is small on choices (TC-9)", () => {
      render(<ChoiceSelector choices={choices} selectedId={null} onSelect={() => {}} />);
      const buttons = screen.getAllByRole("button");
      buttons.forEach((btn) => expect(btn).toHaveClass("text-sm"));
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
