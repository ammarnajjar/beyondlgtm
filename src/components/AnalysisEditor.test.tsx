import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { AnalysisEditor } from "@/components/AnalysisEditor";

const mockPrompt = "Draft your response";

describe("AnalysisEditor", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Render", () => {
    test("renders textarea (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      expect(document.querySelector("textarea")).toBeInTheDocument();
    });

    test("renders prompt as label (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      expect(screen.getByText(mockPrompt)).toBeInTheDocument();
    });

    test("placeholder matches prompt text (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea.placeholder).toBe(mockPrompt);
    });

    test("renders char counter (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      expect(screen.getByText("0 / 500")).toBeInTheDocument();
    });

    test("Submit button is shown when onSubmit is provided (TC-11)", () => {
      render(
        <AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} onSubmit={() => {}} />,
      );
      expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
    });

    test("no Submit button when onSubmit is not provided", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    });
  });

  describe("Character limit", () => {
    test("caps input at 500 characters (TC-12)", () => {
      const onChange = vi.fn();
      const longText = "x".repeat(600);
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={onChange} />);

      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      fireEvent.change(textarea, { target: { value: longText } });

      // onChange should receive capped value
      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
      expect(lastCall[0].length).toBe(500);
    });

    test("shows correct char count after typing (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="123" onChange={() => {}} />);
      expect(screen.getByText("3 / 500")).toBeInTheDocument();
    });

    test("char counter shows 400/500 at 400 chars (TC-12)", () => {
      const text = "x".repeat(400);
      render(<AnalysisEditor prompt={mockPrompt} value={text} onChange={() => {}} />);
      expect(screen.getByText("400 / 500")).toBeInTheDocument();
    });

    test("char counter changes to amber at 400+ chars (TC-12)", () => {
      const text = "x".repeat(400);
      render(<AnalysisEditor prompt={mockPrompt} value={text} onChange={() => {}} />);

      const counter = document.querySelector("[class*='text-amber-500']");
      expect(counter).toBeInTheDocument();
    });

    test("char counter is zinc-400 below 400 chars (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="100" onChange={() => {}} />);
      const counter = document.querySelector("[class*='text-zinc-400']");
      expect(counter).toBeInTheDocument();
    });

    test("caps exactly at 500, not 499 (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value={"x".repeat(500)} onChange={() => {}} />);
      expect(screen.getByText("500 / 500")).toBeInTheDocument();
    });

    test("slicing at 500 prevents extra chars (TC-12)", () => {
      const onChange = vi.fn();
      const text = "x".repeat(501);
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={onChange} />);

      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      fireEvent.change(textarea, { target: { value: text } });

      // onChange receives capped value (500 chars)
      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
      expect(lastCall[0]).toBe("x".repeat(500));
    });
  });

  describe("Focus behavior", () => {
    test("textarea starts with 4 rows (collapsed) (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea.rows).toBe(4);
    });

    test("textarea expands to 6 rows on focus (TC-12)", async () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;

      fireEvent.focus(textarea);
      await waitFor(() => {
        expect(textarea.rows).toBe(6);
      });
    });

    test("textarea collapses back to 4 rows on blur (TC-12)", async () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;

      fireEvent.focus(textarea);
      await waitFor(() => {
        expect(textarea.rows).toBe(6);
      });

      fireEvent.blur(textarea);
      await waitFor(() => {
        expect(textarea.rows).toBe(4);
      });
    });

    test("textarea has transition class for min-height (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea).toHaveClass("transition-[min-height]");
    });

    test("textarea is not resizable (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea).toHaveClass("resize-none");
    });
  });

  describe("Disabled state", () => {
    test("Submit button is disabled when value is empty (TC-11)", () => {
      render(
        <AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} onSubmit={() => {}} />,
      );
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    });

    test("Submit button is disabled when value is only whitespace (TC-11)", () => {
      render(
        <AnalysisEditor prompt={mockPrompt} value="   " onChange={() => {}} onSubmit={() => {}} />,
      );
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    });

    test("Submit button is enabled when value has non-empty text (TC-11)", () => {
      render(
        <AnalysisEditor
          prompt={mockPrompt}
          value="some text"
          onChange={() => {}}
          onSubmit={() => {}}
        />,
      );
      expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    });

    test("Submit button has correct styling (TC-11)", () => {
      render(
        <AnalysisEditor prompt={mockPrompt} value="text" onChange={() => {}} onSubmit={() => {}} />,
      );
      const btn = screen.getByRole("button", { name: "Next" });
      expect(btn).toHaveClass("bg-blue-600");
      expect(btn).toHaveClass("text-white");
    });

    test("Submit button has minimum width (TC-11)", () => {
      render(
        <AnalysisEditor prompt={mockPrompt} value="text" onChange={() => {}} onSubmit={() => {}} />,
      );
      const btn = screen.getByRole("button", { name: "Next" });
      expect(btn).toHaveClass("min-w-16");
    });
  });

  describe("Value propagation", () => {
    test("textarea shows initial value (TC-13)", () => {
      const existingText = "Previously entered analysis";
      render(
        <AnalysisEditor
          prompt={mockPrompt}
          value={existingText}
          onChange={() => {}}
          onSubmit={() => {}}
        />,
      );
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea.value).toBe(existingText);
    });

    test("char counter reflects initial value length (TC-13)", () => {
      const existingText = "123";
      render(<AnalysisEditor prompt={mockPrompt} value={existingText} onChange={() => {}} />);
      expect(screen.getByText("3 / 500")).toBeInTheDocument();
    });

    test("onChange is called on input (TC-13)", () => {
      const onChange = vi.fn();
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={onChange} />);

      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      fireEvent.change(textarea, { target: { value: "hello" } });

      expect(onChange).toHaveBeenCalledWith("hello");
    });
  });

  describe("Submit", () => {
    test("onSubmit is called when Next is clicked (TC-11)", async () => {
      const onSubmit = vi.fn();
      render(
        <AnalysisEditor
          prompt={mockPrompt}
          value="some text"
          onChange={() => {}}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(onSubmit).toHaveBeenCalled();
    });

    test("onSubmit is not called when button is disabled (TC-11)", async () => {
      const onSubmit = vi.fn();
      render(
        <AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} onSubmit={onSubmit} />,
      );

      // Button is disabled, click should be a no-op
      const btn = screen.getByRole("button", { name: "Next" });
      fireEvent.click(btn);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe("Styling", () => {
    test("prompt label has medium font weight (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      expect(screen.getByText(mockPrompt)).toHaveClass("font-medium");
    });

    test("textarea uses monospace font (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea).toHaveClass("font-mono");
    });

    test("textarea uses small text size (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea).toHaveClass("text-sm");
    });

    test("char counter uses tabular nums (TC-12)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      const counter = document.querySelector("[class*='tabular-nums']");
      expect(counter).toBeInTheDocument();
    });
  });

  describe("Dark mode", () => {
    test("label has dark text color (TC-25)", () => {
      render(<AnalysisEditor prompt={mockPrompt} value="" onChange={() => {}} />);
      expect(screen.getByText(mockPrompt)).toHaveClass("dark:text-zinc-300");
    });
  });
});
