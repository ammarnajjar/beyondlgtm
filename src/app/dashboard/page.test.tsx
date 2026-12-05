import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import "@testing-library/jest-dom/vitest";
import DashboardPage from "./page";

describe("DashboardPage", () => {
  describe("Layout composition", () => {
    test("renders Navbar component", () => {
      render(<DashboardPage />);
      expect(screen.getByRole("link", { name: "BeyondLGTM" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    });

    test("wraps content in outer flex container with bg-zinc-50", () => {
      render(<DashboardPage />);
      const outer = document.querySelector(".flex.flex-1.flex-col");
      expect(outer).toHaveClass("bg-zinc-50");
    });

    test("wraps DashboardContent in <main> with centered layout", () => {
      render(<DashboardPage />);
      const mainEl = document.querySelector("main");
      expect(mainEl).toHaveClass("max-w-5xl");
      expect(mainEl).toHaveClass("items-center");
      expect(mainEl).toHaveClass("justify-center");
    });

    test("wraps DashboardContent in max-w-md container", () => {
      render(<DashboardPage />);
      const container = document.querySelector(".max-w-md");
      expect(container).toBeInTheDocument();
      expect(container).toHaveClass("w-full");
    });

    test("has responsive side padding px-4 py-12 on main (TC-7)", () => {
      render(<DashboardPage />);
      const mainEl = document.querySelector("main");
      expect(mainEl).toHaveClass("px-4");
      expect(mainEl).toHaveClass("py-12");
    });

    test("renders DashboardContent placeholder text", () => {
      render(<DashboardPage />);
      expect(screen.getByText("Loading...")).toBeInTheDocument();
    });

    test("Navbar appears above main content (DOM order)", () => {
      render(<DashboardPage />);
      const outer = document.querySelector(".flex.flex-1.flex-col");
      if (!outer) throw new Error("Outer container not found");
      const children = Array.from(outer.children);
      const headerIndex = children.findIndex((el) => el.tagName === "HEADER");
      const mainIndex = children.findIndex((el) => el.tagName === "MAIN");
      expect(headerIndex).toBeLessThan(mainIndex);
    });
  });
});
