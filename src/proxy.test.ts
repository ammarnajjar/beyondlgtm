import { beforeEach, describe, expect, test, vi } from "vitest";

// vi.mock hoists — defined at module level
vi.mock("next/server", () => ({
  NextResponse: {
    redirect: (...args: unknown[]) => {
      redirectedMock(...args);
      return { redirected: true, url: (args[0] as URL)?.href, status: 307 };
    },
    next: () => {
      nextMock();
      return { next: true };
    },
  },
}));

const redirectedMock = vi.fn();
const nextMock = vi.fn();

let proxyHandler: (request: {
  url: string;
  nextUrl: { pathname: string };
  cookies: { getAll: () => Array<{ name: string; value: string }> };
}) => Promise<unknown>;

beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  proxyHandler = ((await import("./proxy")).default ??
    (await import("./proxy"))) as unknown as typeof proxyHandler;
});

describe("proxy.ts — middleware redirect logic", () => {
  function makeRequest(pathname: string, cookies: Array<{ name: string; value: string }>) {
    const url = `http://localhost:3000${pathname}`;
    return proxyHandler({
      url,
      nextUrl: { pathname },
      cookies: { getAll: () => cookies },
    });
  }

  test("redirects root path when session cookie present", async () => {
    await makeRequest("/", [{ name: "auth.session.token", value: "abc123" }]);
    expect(redirectedMock).toHaveBeenCalled();
    expect(nextMock).not.toHaveBeenCalled();
  });

  test("redirects /login when session cookie present", async () => {
    await makeRequest("/login", [{ name: "session", value: "xyz789" }]);
    expect(redirectedMock).toHaveBeenCalled();
    expect(nextMock).not.toHaveBeenCalled();
  });

  test("does not redirect root when no session cookie", async () => {
    await makeRequest("/", []);
    expect(redirectedMock).not.toHaveBeenCalled();
    expect(nextMock).toHaveBeenCalled();
  });

  test("does not redirect /login when no session cookie", async () => {
    await makeRequest("/login", []);
    expect(redirectedMock).not.toHaveBeenCalled();
    expect(nextMock).toHaveBeenCalled();
  });

  test("allows other paths regardless of session", async () => {
    await makeRequest("/dashboard", [{ name: "auth.session.token", value: "abc123" }]);
    expect(redirectedMock).not.toHaveBeenCalled();
    expect(nextMock).toHaveBeenCalled();
  });

  test("allows other paths when not logged in", async () => {
    await makeRequest("/challenge/test-scenario", []);
    expect(redirectedMock).not.toHaveBeenCalled();
    expect(nextMock).toHaveBeenCalled();
  });

  test("matches session cookie by name substring", async () => {
    await makeRequest("/", [
      { name: "something_else", value: "nope" },
      { name: "has_session_data", value: "yes" },
    ]);
    expect(redirectedMock).toHaveBeenCalled();
  });

  test("matches auth cookie by name substring", async () => {
    await makeRequest("/", [{ name: "something_auth_stuff", value: "yes" }]);
    expect(redirectedMock).toHaveBeenCalled();
  });
});
