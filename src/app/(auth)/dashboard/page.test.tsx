import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import "@testing-library/jest-dom/vitest";
import DashboardPage from "./page";

describe("DashboardPage", () => {
  describe("Layout composition", () => {
    test("wraps DashboardContent in max-w-md container", () => {
      render(<DashboardPage />);
      const container = document.querySelector(".max-w-md");
      expect(container).toBeInTheDocument();
      expect(container).toHaveClass("w-full");
    });

    test("renders DashboardContent placeholder text", () => {
      render(<DashboardPage />);
      expect(screen.getByText("Loading...")).toBeInTheDocument();
    });
  });
});
