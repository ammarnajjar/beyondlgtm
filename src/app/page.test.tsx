import { beforeEach, describe, expect, test, vi } from "vitest";

const mockRedirect = vi.fn();

// vi.mock hoists — module level
vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => mockRedirect(...args),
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

describe("Home page — session redirect", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "test");
    process.env.BETTER_AUTH_SECRET = "test-secret-for-testing";
  });

  test("redirects to /dashboard when session exists", async () => {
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

    const Home = await import("@/app/page");
    await Home.default();

    expect(mockRedirect).toHaveBeenCalledWith("/dashboard");
  });

  test("renders landing page when no session", async () => {
    const { cookies } = await import("next/headers");
    const { auth } = await import("@/lib/auth");

    vi.mocked(cookies).mockResolvedValue({ getAll: () => [] } as never);
    vi.mocked(auth.api.getSession).mockResolvedValue(null);

    const Home = await import("@/app/page");
    const result = await Home.default();

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(result.props.children[0].props.className).toContain("text-center");
  });

  test("redirects when session cookie has any session-like name", async () => {
    const { cookies } = await import("next/headers");
    const { auth } = await import("@/lib/auth");

    vi.mocked(cookies).mockResolvedValue({
      getAll: () => [{ name: "session", value: "xyz789" }],
    } as never);
    vi.mocked(auth.api.getSession).mockResolvedValue({
      session: {
        id: "s2",
        userId: "u2",
        expiresAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        token: "tok2",
      },
      user: {
        id: "u2",
        email: "test@example.com",
        name: "Test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    const Home = await import("@/app/page");
    await Home.default();

    expect(mockRedirect).toHaveBeenCalledWith("/dashboard");
  });
});
