import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import DashboardPage from "./dashboard/page";
import ProtectedLayout from "./layout";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn().mockReturnValue("/"),
  useRouter: vi.fn().mockReturnValue({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("ProtectedLayout", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test("renders Navbar", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ user: { id: "u1", name: "Test", email: "test@example.com" } }),
    } as Response);
    render(
      <ProtectedLayout>
        <DashboardPage />
      </ProtectedLayout>,
    );
    await waitFor(() => screen.getByRole("link", { name: "Dashboard" }));
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  test("renders children inside <main> element", () => {
    render(
      <ProtectedLayout>
        <DashboardPage />
      </ProtectedLayout>,
    );
    expect(document.querySelector("main")).toBeInTheDocument();
    expect(document.querySelector("main")).toHaveClass("flex");
    expect(document.querySelector("main")).toHaveClass("flex-1");
    expect(document.querySelector("main")).toHaveClass("bg-zinc-50");
    expect(document.querySelector("main")).toHaveClass("dark:bg-black");
  });

  test("renders DashboardContent inside layout wrapper", () => {
    render(
      <ProtectedLayout>
        <DashboardPage />
      </ProtectedLayout>,
    );
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(document.querySelector(".max-w-md")).toBeInTheDocument();
  });
});
