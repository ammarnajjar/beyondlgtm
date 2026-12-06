import { render } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

vi.mock("next/navigation", () => ({
  redirect: () => {
    throw new Error("redirect");
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock("@/lib/seo", () => ({
  siteUrl: vi.fn(() => "https://beyondlgtm.com"),
  JsonLd: ({ data }: { data: unknown }) => (
    <script type="application/ld+json">{JSON.stringify(data)}</script>
  ),
}));

vi.mock("@/components/AppFooter", () => ({
  AppFooter: () => <footer data-testid="footer">Footer</footer>,
}));

async function mockGuest() {
  const { cookies } = await import("next/headers");
  const { auth } = await import("@/lib/auth");
  vi.mocked(cookies).mockResolvedValue({ getAll: () => [] } as never);
  vi.mocked(auth.api.getSession).mockResolvedValue(null);
}

describe("Home page — guest CTAs", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("renders 'Play a free challenge' button for guests", async () => {
    await mockGuest();
    const Home = await import("@/app/page");
    const { container } = render((await Home.default()) as React.ReactElement);
    expect(container.textContent).toContain("Play a free challenge");
  });

  test("'Play a free challenge' links to the first challenge", async () => {
    await mockGuest();
    const Home = await import("@/app/page");
    const { container } = render((await Home.default()) as React.ReactElement);
    const link = container.querySelector('a[href="/challenge/001-production-regression"]');
    expect(link).toBeInTheDocument();
    expect(link?.textContent).toContain("Play a free challenge");
  });

  test("renders 'Sign in' button for guests", async () => {
    await mockGuest();
    const Home = await import("@/app/page");
    const { container } = render((await Home.default()) as React.ReactElement);
    expect(container.textContent).toContain("Sign in");
  });

  test("'Sign in' links to /login", async () => {
    await mockGuest();
    const Home = await import("@/app/page");
    const { container } = render((await Home.default()) as React.ReactElement);
    const link = container.querySelector('a[href="/login"]');
    expect(link).toBeInTheDocument();
    expect(link?.textContent).toContain("Sign in");
  });

  test("does not render CTAs when user is authenticated (redirects to /dashboard)", async () => {
    const { cookies } = await import("next/headers");
    const { auth } = await import("@/lib/auth");

    vi.mocked(cookies).mockResolvedValue({
      getAll: () => [{ name: "auth.session.token", value: "abc123" }],
    } as never);
    vi.mocked(auth.api.getSession).mockResolvedValue({
      session: {
        id: "s1",
        userId: "u1",
        expiresAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        token: "tok1",
      },
      user: {
        id: "u1",
        email: "test@example.com",
        name: "Test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    await expect(async () => {
      const Home = await import("@/app/page");
      await Home.default();
    }).rejects.toThrow("redirect");
  });
});
