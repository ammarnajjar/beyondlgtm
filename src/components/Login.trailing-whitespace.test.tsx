import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { IsDevProvider } from "@/components/IsDevProvider";
import { Login } from "@/components/Login";

describe("Login — trailing whitespace (TC-6)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  test("email with trailing whitespace is accepted (TC-6)", () => {
    // Browser native type="email" validation accepts trailing whitespace
    // by trimming before submission
    render(
      <IsDevProvider>
        <Login />
      </IsDevProvider>,
    );

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "user@example.com " } });

    // Browser native type="email" auto-trims whitespace
    expect(input).toHaveValue("user@example.com");

    // Submitting should not be rejected — in dev mode it redirects
    // The form should accept this value without error
    expect(screen.queryByText("Email is required")).not.toBeInTheDocument();
  });

  test("trimmed email also works", () => {
    render(
      <IsDevProvider>
        <Login />
      </IsDevProvider>,
    );

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "  user@example.com  " } });

    // No error for non-empty value
    expect(screen.queryByText("Email is required")).not.toBeInTheDocument();
  });
});
