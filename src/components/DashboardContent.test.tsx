import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { DashboardContent } from "@/components/DashboardContent";

function mockSession(data: { session: unknown; user: unknown } | null) {
  vi.spyOn(window, "fetch").mockResolvedValue({
    ok: true,
    json: async () => data,
  } as Response);
}

function mockFetchError() {
  vi.spyOn(window, "fetch").mockRejectedValue(new Error("Network error"));
}

function mockFetchTimeout() {
  // Never resolves — simulates infinite loading
  vi.spyOn(window, "fetch").mockReturnValue(new Promise(() => {}));
}

describe("DashboardContent", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Loading state (TC-5)", () => {
    test("shows Loading... while fetching session", async () => {
      mockFetchTimeout();
      render(<DashboardContent />);
      expect(screen.getByText("Loading...")).toBeInTheDocument();
    });
  });

  describe("Logged-in user (TC-1)", () => {
    test("renders greeting with user name", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "Alice", email: "alice@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Welcome, Alice")).toBeInTheDocument();
      });
    });

    test("shows empty state message", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "Bob", email: "bob@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(
          screen.getByText("No progress yet. Play a challenge to get started."),
        ).toBeInTheDocument();
      });
    });

    test("hides sign-in prompt when logged in", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "Charlie", email: "charlie@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.queryByText("Sign in to view your progress")).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
      });
    });

    test("renders greeting when name is empty string", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "", email: "empty@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText(/Welcome/)).toBeInTheDocument();
        // React renders undefined as empty string in JSX text nodes
      });
    });

    test("renders greeting when name is null — no 'undefined' in UI (TC-8)", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: null as unknown as string, email: "null-name@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        // React renders null as empty string — no "null" text in greeting
        expect(screen.queryByText(/null/i)).not.toBeInTheDocument();
      });
    });

    test("shows play challenge link with correct href", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "Eve", email: "eve@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        const playLink = screen.getByRole("link", { name: "Play your first challenge" });
        expect(playLink).toBeInTheDocument();
        expect(playLink).toHaveAttribute("href", "/challenge/001-production-regression");
        expect(playLink).toHaveClass("bg-blue-600");
        expect(playLink).toHaveClass("text-white");
      });
    });

    test("play challenge link is visible when guest is logged in", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "Frank", email: "frank@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.queryByText("Sign in to view your progress")).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Play your first challenge" })).toBeInTheDocument();
      });
    });

    test("renders with session token present", async () => {
      mockSession({
        session: { token: "xyz789", userId: "usr-2", expiresAt: "2099-06-01" },
        user: { id: "usr-2", name: "Dave", email: "dave@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Welcome, Dave")).toBeInTheDocument();
      });
    });
  });

  describe("Guest user (TC-2)", () => {
    test("shows sign-in prompt when no session", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
      });
    });

    test("shows sign-in prompt when session null but user exists (should not happen, but guard)", async () => {
      mockSession({
        session: { token: null, userId: null, expiresAt: null },
        user: null,
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
      });
    });

    test("renders Sign in link", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const signInLink = screen.getByRole("link", { name: "Sign in" });
        expect(signInLink).toBeInTheDocument();
        expect(signInLink).toHaveAttribute("href", "/login");
      });
    });

    test("Sign in link is native <a> tag (hard navigation, TC-2)", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const signInLink = screen.getByRole("link", { name: "Sign in" });
        expect(signInLink.tagName).toBe("A");
      });
    });

    test("hides greeting when not logged in", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.queryByText(/Welcome,/)).not.toBeInTheDocument();
        expect(screen.queryByText("No progress yet")).not.toBeInTheDocument();
      });
    });
  });

  describe("Error handling (TC-6)", () => {
    test("fetch network error treats as guest (TC-6)", async () => {
      mockFetchError();
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
      });
    });

    test("fetch error does not crash app", async () => {
      mockFetchError();
      render(<DashboardContent />);

      await waitFor(() => {
        // Should render guest state, not throw
        expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
      });
    });

    test("fetch returns non-JSON body — treats as no session", async () => {
      vi.spyOn(window, "fetch").mockResolvedValue({
        ok: true,
        json: async () => {
          throw new SyntaxError("Invalid JSON");
        },
      } as unknown as Response);
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
      });
    });

    test("fetch returns 500 — treats as guest (TC-7)", async () => {
      vi.spyOn(window, "fetch").mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: "Internal Server Error" }),
      } as unknown as Response);
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
      });
    });

    test("401 Unauthorized — treats as guest (TC-6, expired session)", async () => {
      vi.spyOn(window, "fetch").mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: "Unauthorized" }),
      } as unknown as Response);
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
      });
    });
  });

  describe("Security (TC-11)", () => {
    test("XSS: script tag in user name renders as escaped text, not HTML (TC-11)", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "<script>alert(1)</script>", email: "xss@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        const greeting = screen.getByText("Welcome, <script>alert(1)</script>");
        expect(greeting).toBeInTheDocument();
        // Verify the script tag is not parsed as HTML
        expect(screen.queryByRole("img", { name: "alert(1)" })).toBeNull();
      });
    });

    test("XSS: HTML entities in user name are escaped", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "Bob &amp; Alice", email: "bob@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        expect(screen.getByText("Welcome, Bob &amp; Alice")).toBeInTheDocument();
      });
    });

    test("XSS: SVG onerror in user name is safe", async () => {
      mockSession({
        session: { token: "abc123", userId: "usr-1", expiresAt: "2099-01-01" },
        user: { id: "usr-1", name: "<svg/onload=alert(1)>", email: "svg@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        const greeting = screen.getByText("Welcome, <svg/onload=alert(1)>");
        expect(greeting).toBeInTheDocument();
      });
    });
  });

  describe("State transitions", () => {
    test("transitions from loading to logged-in state", async () => {
      let resolve: ((value: Response) => void) | undefined;
      const promise = new Promise<Response>((r) => {
        resolve = r;
      });
      const spy = vi.spyOn(window, "fetch");
      spy.mockReturnValue(promise as unknown as Promise<Response>);

      render(<DashboardContent />);
      expect(screen.getByText("Loading...")).toBeInTheDocument();

      if (resolve)
        resolve({
          ok: true,
          json: async () => ({
            session: { token: "abc", userId: "1", expiresAt: "2099-01-01" },
            user: { id: "1", name: "Transition", email: "trans@example.com" },
          }),
        } as unknown as Response);

      await waitFor(() => {
        expect(screen.getByText("Welcome, Transition")).toBeInTheDocument();
        expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
      });
    });

    test("transitions from loading to guest state", async () => {
      let resolve: ((value: Response) => void) | undefined;
      const promise = new Promise<Response>((r) => {
        resolve = r;
      });
      const spy = vi.spyOn(window, "fetch");
      spy.mockReturnValue(promise as unknown as Promise<Response>);

      render(<DashboardContent />);
      expect(screen.getByText("Loading...")).toBeInTheDocument();

      if (resolve)
        resolve({
          ok: true,
          json: async () => null,
        } as unknown as Response);

      await waitFor(() => {
        expect(screen.getByText("Sign in to view your progress")).toBeInTheDocument();
        expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
      });
    });
  });

  describe("Mobile-first (TC-13)", () => {
    test("sign-in link has touch target height >= 44px (h-12 = 48px)", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const link = screen.getByRole("link", { name: "Sign in" });
        expect(link).toHaveClass("h-12");
      });
    });

    test("content is centered in parent", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const container = document.querySelector(".flex-col.items-center");
        expect(container).toBeInTheDocument();
      });
    });

    test("empty state text is centered", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const container = document.querySelector(".flex-col.items-center");
        expect(container).toHaveClass("text-center");
      });
    });
  });

  describe("Dark mode (TC-16)", () => {
    test("sign-in prompt has dark mode text classes", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const text = screen.getByText("Sign in to view your progress");
        expect(text).toHaveClass("dark:text-zinc-400");
      });
    });

    test("greeting has dark mode text classes", async () => {
      mockSession({
        session: { token: "abc", userId: "1", expiresAt: "2099-01-01" },
        user: { id: "1", name: "DarkMode", email: "dark@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        const heading = screen.getByText("Welcome, DarkMode");
        expect(heading).toHaveClass("dark:text-zinc-50");
      });
    });

    test("sign-in button has dark mode variant", async () => {
      mockSession(null);
      render(<DashboardContent />);

      await waitFor(() => {
        const link = screen.getByRole("link", { name: "Sign in" });
        expect(link).toHaveClass("dark:bg-zinc-50");
        expect(link).toHaveClass("dark:text-zinc-900");
        expect(link).toHaveClass("dark:hover:bg-zinc-50/90");
      });
    });

    test("empty state has dark mode text class", async () => {
      mockSession({
        session: { token: "abc", userId: "1", expiresAt: "2099-01-01" },
        user: { id: "1", name: "Dark", email: "dark@example.com" },
      });
      render(<DashboardContent />);

      await waitFor(() => {
        const text = screen.getByText("No progress yet. Play a challenge to get started.");
        expect(text).toHaveClass("dark:text-zinc-400");
      });
    });
  });
});
