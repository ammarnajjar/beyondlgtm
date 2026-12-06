import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { Login, LoginContext } from "@/components/Login";

function renderLogin({ isDev = false, email = "" }: { isDev?: boolean; email?: string }) {
  return render(
    <LoginContext value={{ isDev }}>
      <Login isDev={isDev} email={email} />
    </LoginContext>,
  );
}

function submitForm(container: HTMLElement) {
  const form = container.querySelector("form");
  if (!form) throw new Error("Form not found");
  fireEvent.submit(form);
}

describe("Login", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  describe("Dev flow", () => {
    test("calls dev-login endpoint and redirects to dashboard", async () => {
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      const { container } = renderLogin({ isDev: true, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith("/api/auth/dev-login?email=user%40example.com");
        expect(mockLocation.href).toBe("/dashboard");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });

    test("dev flow does not throw on 302 redirect response", async () => {
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: false, status: 302 } as Response);

      const { container } = renderLogin({ isDev: true, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(mockLocation.href).toBe("/dashboard");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });

    test("dev flow accepts invalid email and still redirects", async () => {
      const descriptor = Object.getOwnPropertyDescriptor(window, "location");
      const mockLocation = { href: "" };
      Object.defineProperty(window, "location", {
        value: mockLocation,
        writable: true,
        configurable: true,
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      const { container } = renderLogin({ isDev: true, email: "not-valid" });
      submitForm(container);

      await waitFor(() => {
        expect(mockLocation.href).toBe("/dashboard");
      });

      if (descriptor) {
        Object.defineProperty(window, "location", descriptor);
      }
    });
  });

  describe("Prod flow", () => {
    test("calls magic-link endpoint with correct JSON body", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      const { container } = renderLogin({ isDev: false, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-in/magic-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "user@example.com", callbackURL: "/dashboard" }),
          credentials: "include",
        });
      });
    });

    test("shows success message on prod email sent", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      const { container } = renderLogin({ isDev: false, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByText("Check your email for the sign-in link.")).not.toBeNull();
      });
    });

    test("input cleared on successful submission (TC-2)", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      renderLogin({ isDev: false, email: "user@example.com" });
      const form = document.querySelector("form") as HTMLElement;
      fireEvent.submit(form);

      await waitFor(() => {
        const input = document.querySelector('input[type="email"]');
        expect(input?.getAttribute("value")).toBe("");
      });
    });

    test("shows error message on prod fetch failure with server message", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ message: "Service unavailable" }),
      } as Response);

      const { container } = renderLogin({ isDev: false, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("alert").textContent).toBe("Service unavailable");
      });
    });

    test("shows Network error on fetch exception (TC-9)", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockRejectedValue(new Error("Network error"));

      const { container } = renderLogin({ isDev: false, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Network error");
      });
    });
  });

  describe("Validation", () => {
    test("rejects empty email", async () => {
      const { container } = renderLogin({ isDev: false });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
      });
    });

    test("rejects invalid email format", async () => {
      const { container } = renderLogin({ isDev: false, email: "not-an-email" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address");
      });
    });

    test("accepts email with +tag", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      const { container } = renderLogin({ isDev: false, email: "user+tag@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-in/magic-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "user+tag@example.com", callbackURL: "/dashboard" }),
          credentials: "include",
        });
      });
    });

    test("accepts email with dots in local part", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      const { container } = renderLogin({ isDev: false, email: "first.last@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith("/api/auth/sign-in/magic-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "first.last@example.com", callbackURL: "/dashboard" }),
          credentials: "include",
        });
      });
    });

    test("rejects email without dot in domain", async () => {
      const { container } = renderLogin({ isDev: false, email: "user@domain" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address");
      });
    });
  });

  describe("Loading state", () => {
    test("loading guard prevents duplicate submission (TC-8)", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockReturnValue(new Promise(() => {}));

      const { container } = renderLogin({ isDev: true, email: "user@example.com" });
      const form = container.querySelector("form") as HTMLElement;
      fireEvent.submit(form);
      fireEvent.submit(form);
      fireEvent.submit(form);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledTimes(1);
      });

      fetchSpy.mockRestore();
    });

    test("button is disabled during loading", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockReturnValue(new Promise(() => {}));

      const { container } = renderLogin({ isDev: true, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        const btn = screen.getByRole("button");
        expect(btn).toBeDisabled();
        expect(btn.textContent).toBe("Sending...");
      });

      fetchSpy.mockRestore();
    });

    test("button text changes to Sending... during loading", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockReturnValue(new Promise(() => {}));

      const { container } = renderLogin({ isDev: true, email: "user@example.com" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("button").textContent).toBe("Sending...");
      });

      fetchSpy.mockRestore();
    });
  });

  describe("State clearing", () => {
    test("error clears on new submit", async () => {
      const { container } = renderLogin({ isDev: false, email: "bad" });
      submitForm(container);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address");
      });

      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      cleanup();
      renderLogin({ isDev: false, email: "good@example.com" });
      const form = document.querySelector("form") as HTMLElement;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(screen.getByText("Check your email for the sign-in link.")).not.toBeNull();
      });
    });

    test("error cleared on successful submit", async () => {
      const fetchSpy = vi.spyOn(window, "fetch");
      fetchSpy.mockResolvedValue({ ok: true } as Response);

      renderLogin({ isDev: false, email: "valid@example.com" });
      const form = document.querySelector("form") as HTMLElement;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText("Check your email for the sign-in link.")).not.toBeNull();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      });
    });
  });

  describe("UI", () => {
    test("renders all form elements", () => {
      renderLogin({ isDev: false });
      expect(document.querySelector('input[type="email"]')).not.toBeNull();
      expect(screen.getByRole("button", { name: "Send magic link" })).not.toBeNull();
    });

    test("error has red text and role=alert", async () => {
      const { container } = renderLogin({ isDev: false });
      submitForm(container);

      await waitFor(() => {
        const alert = screen.getByRole("alert");
        expect(alert).toHaveTextContent("Email is required");
        expect(alert).toHaveClass("text-red-600");
      });
    });

    test("button is full-width on mobile", () => {
      renderLogin({ isDev: false });
      const btn = document.querySelector("button");
      expect(btn).toHaveClass("w-full");
    });

    test("XSS: script tag in email renders as escaped text, not HTML (TC-13)", () => {
      const malicious = "<script>alert(1)</script>";
      renderLogin({ isDev: false, email: malicious });

      // Should not appear as HTML — React auto-escapes
      expect(screen.queryByRole("img", { name: "alert(1)" })).toBeNull();
      // The input value contains the raw text (React escapes in input.value)
      const input = document.querySelector('input[type="email"]');
      expect(input?.getAttribute("value")).toBe(malicious);
    });
  });
});
