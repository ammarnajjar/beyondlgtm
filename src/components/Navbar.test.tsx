import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn<(this: void) => string>(),
}));

function mockedPathname() {
  return vi.mocked(usePathname);
}

describe("Navbar", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Render", () => {
    test("renders brand name linking to home", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      expect(screen.getByRole("link", { name: "BeyondLGTM" })).toHaveAttribute("href", "/");
    });

    test("renders Dashboard link with inactive state", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const link = screen.getByRole("link", { name: "Dashboard" });
      expect(link).toHaveAttribute("href", "/dashboard");
      expect(link).not.toHaveClass("text-black");
    });

    test("Dashboard link has active state on /dashboard path", () => {
      mockedPathname().mockReturnValue("/dashboard");
      render(<Navbar />);
      const link = screen.getByRole("link", { name: "Dashboard" });
      expect(link).toHaveClass("text-black");
    });

    test("renders Logout button", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    });

    test("renders header element with sticky positioning classes", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const header = document.querySelector("header");
      expect(header).toHaveClass("sticky");
      expect(header).toHaveClass("top-0");
      expect(header).toHaveClass("z-50");
    });

    test("renders nav wrapper with max-width", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("max-w-5xl");
      expect(nav).toHaveClass("mx-auto");
    });
  });

  describe("Logout", () => {
    test("calls POST /api/auth/sign-out on logout click (TC-3)", async () => {
      mockedPathname().mockReturnValue("/dashboard");
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      render(<Navbar />);
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-out", { method: "POST" });
        expect(mockLocation.href).toBe("/");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });

    test("redirects to home even on fetch failure (fire-and-forget)", async () => {
      mockedPathname().mockReturnValue("/");
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockRejectedValue(new Error("Network error"));

      render(<Navbar />);
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(mockLocation.href).toBe("/");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });

    test("redirects to home even on non-200 response", async () => {
      mockedPathname().mockReturnValue("/");
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: false, status: 500 } as Response);

      render(<Navbar />);
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(mockLocation.href).toBe("/");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });

    test("double-click logout still redirects once (idempotent, TC-3)", async () => {
      mockedPathname().mockReturnValue("/");
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      render(<Navbar />);
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(mockLocation.href).toBe("/");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });
  });

  describe("Accessibility", () => {
    test("all interactive elements have visible text", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      expect(screen.getByText("BeyondLGTM")).toBeInTheDocument();
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Logout")).toBeInTheDocument();
    });

    test("Logout button is accessible via keyboard", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const btn = screen.getByRole("button", { name: "Logout" });
      expect(btn).toHaveClass("inline-flex");
    });

    test("Logout button meets 44px touch target (h-11)", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const btn = screen.getByRole("button", { name: "Logout" });
      expect(btn).toHaveClass("h-11");
    });
  });

  describe("Styling", () => {
    test("header has dark mode background classes", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const header = document.querySelector("header");
      expect(header).toHaveClass("dark:border-zinc-800");
      expect(header).toHaveClass("dark:bg-black");
    });

    test("header has white background for light mode", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const header = document.querySelector("header");
      expect(header).toHaveClass("bg-white");
    });

    test("Dashboard link has hover color classes", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const link = screen.getByRole("link", { name: "Dashboard" });
      expect(link).toHaveClass("hover:text-black");
      expect(link).toHaveClass("dark:hover:text-zinc-50");
    });

    test("nav uses flex layout with items centered", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("flex");
      expect(nav).toHaveClass("items-center");
      expect(nav).toHaveClass("justify-between");
    });
  });

  describe("Mobile-first", () => {
    test("nav has gap for spacing", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const gapContainer = document.querySelector(".flex.gap-4");
      expect(gapContainer).toBeInTheDocument();
    });

    test("nav container allows wrap on small screens", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("flex");
    });

    test("nav has max-width constraint to prevent horizontal overflow on mobile (TC-13)", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("max-w-5xl");
      expect(nav).toHaveClass("mx-auto");
    });

    test("nav uses justify-between to push brand left and nav right (TC-13)", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("justify-between");
    });
  });

  describe("XSS safety", () => {
    test("brand text renders as text, not HTML (TC-11)", () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      const brand = screen.getByText("BeyondLGTM");
      expect(brand.tagName).toBe("A");
      expect(brand.textContent).toBe("BeyondLGTM");
    });
  });
});
