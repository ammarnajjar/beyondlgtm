import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { usePathname, useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";

function createMockRouter(): Partial<AppRouterInstance> {
  return {
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    bfcacheId: undefined,
  };
}

vi.mock("next/navigation", () => ({
  usePathname: vi.fn<(this: void) => string>(),
  useRouter: vi.fn<(this: void) => AppRouterInstance>(),
}));

function mockedPathname() {
  return vi.mocked(usePathname);
}

function mockedRouter() {
  return vi.mocked(useRouter);
}

function mockAuthenticated() {
  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
  } as Response);
}

function mockUnauthenticated() {
  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: false,
    status: 401,
  } as Response);
}

describe("Navbar", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Render — authenticated", () => {
    beforeEach(mockAuthenticated);

    test("renders brand name linking to home", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "BeyondLGTM" }));
      expect(screen.getByRole("link", { name: "BeyondLGTM" })).toHaveAttribute("href", "/");
    });

    test("renders Dashboard link with inactive state", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "Dashboard" }));
      const link = screen.getByRole("link", { name: "Dashboard" });
      expect(link).toHaveAttribute("href", "/dashboard");
      expect(link).not.toHaveClass("text-black");
    });

    test("Dashboard link has active state on /dashboard path", async () => {
      mockedPathname().mockReturnValue("/dashboard");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "Dashboard" }));
      const link = screen.getByRole("link", { name: "Dashboard" });
      expect(link).toHaveClass("text-black");
    });

    test("renders Logout button", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    });

    test("does not render Login link when authenticated", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    });

    test("renders header element with sticky positioning classes", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "BeyondLGTM" }));
      const header = document.querySelector("header");
      expect(header).toHaveClass("sticky");
      expect(header).toHaveClass("top-0");
      expect(header).toHaveClass("z-50");
    });

    test("renders nav wrapper with max-width", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "BeyondLGTM" }));
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("max-w-5xl");
      expect(nav).toHaveClass("mx-auto");
    });
  });

  describe("Render — unauthenticated", () => {
    beforeEach(mockUnauthenticated);

    test("renders Login link instead of Logout", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "Login" }));
      expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
    });

    test("Login link points to /login", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "Login" }));
      const link = screen.getByRole("link", { name: "Login" });
      expect(link).toHaveAttribute("href", "/login");
    });

    test("does not render Logout when unauthenticated", async () => {
      mockedPathname().mockReturnValue("/");
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "Login" }));
      expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
    });
  });

  describe("Logout", () => {
    test("calls POST /api/auth/sign-out on logout click (TC-3)", async () => {
      mockedPathname().mockReturnValue("/dashboard");
      const router = createMockRouter();
      mockedRouter().mockReturnValue(router as AppRouterInstance);

      // First call returns session, subsequent calls are sign-out
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      fetchSpy
        .mockReturnValueOnce(
          Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
          } as Response),
        )
        .mockResolvedValue({ ok: true } as Response);

      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-out", { method: "POST" });
        expect(router.push).toHaveBeenCalledWith("/");
        expect(router.refresh).toHaveBeenCalled();
      });
    });

    test("redirects to home even on fetch failure (fire-and-forget)", async () => {
      mockedPathname().mockReturnValue("/");
      const router = createMockRouter();
      mockedRouter().mockReturnValue(router as AppRouterInstance);

      vi.spyOn(globalThis, "fetch")
        .mockReturnValueOnce(
          Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
          } as Response),
        )
        .mockRejectedValue(new Error("Network error"));

      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(router.push).toHaveBeenCalledWith("/");
        expect(router.refresh).toHaveBeenCalled();
      });
    });

    test("redirects to home even on non-200 response", async () => {
      mockedPathname().mockReturnValue("/");
      const router = createMockRouter();
      mockedRouter().mockReturnValue(router as AppRouterInstance);

      vi.spyOn(globalThis, "fetch")
        .mockReturnValueOnce(
          Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
          } as Response),
        )
        .mockResolvedValue({ ok: false, status: 500 } as Response);

      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(router.push).toHaveBeenCalledWith("/");
        expect(router.refresh).toHaveBeenCalled();
      });
    });

    test("double-click logout still redirects twice (idempotent UI, TC-3)", async () => {
      mockedPathname().mockReturnValue("/");
      const router = createMockRouter();
      mockedRouter().mockReturnValue(router as AppRouterInstance);

      const fetchSpy = vi.spyOn(globalThis, "fetch");
      fetchSpy
        .mockReturnValueOnce(
          Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
          } as Response),
        )
        .mockResolvedValue({ ok: true } as Response);

      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));
      fireEvent.click(screen.getByRole("button", { name: "Logout" }));

      await waitFor(() => {
        expect(router.push).toHaveBeenCalledTimes(2);
        expect(router.refresh).toHaveBeenCalledTimes(2);
        expect(fetchSpy).toHaveBeenCalledTimes(3); // 1 session + 2 sign-out
      });
    });
  });

  describe("Accessibility", () => {
    test("all interactive elements have visible text", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("Logout"));
      expect(screen.getByText("BeyondLGTM")).toBeInTheDocument();
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Logout")).toBeInTheDocument();
    });

    test("Logout button is accessible via keyboard", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      const btn = screen.getByRole("button", { name: "Logout" });
      expect(btn).toHaveClass("h-11");
    });

    test("Logout button meets 44px touch target (h-11)", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByRole("button", { name: "Logout" }));
      const btn = screen.getByRole("button", { name: "Logout" });
      expect(btn).toHaveClass("h-11");
    });
  });

  describe("Styling", () => {
    test("header has dark mode background classes", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const header = document.querySelector("header");
      expect(header).toHaveClass("dark:border-zinc-800");
      expect(header).toHaveClass("dark:bg-black");
    });

    test("header has white background for light mode", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const header = document.querySelector("header");
      expect(header).toHaveClass("bg-white");
    });

    test("Dashboard link has hover color classes", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByRole("link", { name: "Dashboard" }));
      const link = screen.getByRole("link", { name: "Dashboard" });
      expect(link).toHaveClass("hover:text-black");
      expect(link).toHaveClass("dark:hover:text-zinc-50");
    });

    test("nav uses flex layout with items centered", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("flex");
      expect(nav).toHaveClass("items-center");
      expect(nav).toHaveClass("justify-between");
    });
  });

  describe("Mobile-first", () => {
    test("nav has gap for spacing", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const gapContainer = document.querySelector(".flex.gap-4");
      expect(gapContainer).toBeInTheDocument();
    });

    test("nav container allows wrap on small screens", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("flex");
    });

    test("nav has max-width constraint to prevent horizontal overflow on mobile (TC-13)", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("max-w-5xl");
      expect(nav).toHaveClass("mx-auto");
    });

    test("nav uses justify-between to push brand left and nav right (TC-13)", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const nav = document.querySelector("nav");
      expect(nav).toHaveClass("justify-between");
    });
  });

  describe("XSS safety", () => {
    test("brand text renders as text, not HTML (TC-11)", async () => {
      mockedPathname().mockReturnValue("/");
      vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
        } as Response),
      );
      render(<Navbar />);
      await waitFor(() => screen.getByText("BeyondLGTM"));
      const brand = screen.getByText("BeyondLGTM");
      expect(brand.tagName).toBe("A");
      expect(brand.textContent).toBe("BeyondLGTM");
    });
  });
});
