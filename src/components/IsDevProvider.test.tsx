import { cleanup, render } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { IsDevProvider } from "./IsDevProvider";

// vi.mock hoists above all top-level code. Use vi.hoisted so we
// can create a real React context AND a useLogin hook that reads it.
const { MockContext, useLogin } = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require("react");
  const ctx = React.createContext({ isDev: false });
  return { MockContext: ctx, useLogin: () => React.useContext(ctx) };
});

vi.mock("@/components/Login", () => ({
  useLogin,
  LoginContext: MockContext,
}));

describe("IsDevProvider", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
    vi.resetModules();
  });

  test("provides children unchanged", () => {
    render(
      <IsDevProvider>
        <span data-testid="child">Hello</span>
      </IsDevProvider>,
    );
    expect(document.querySelector('[data-testid="child"]')?.textContent).toBe("Hello");
  });

  function captureIsDev() {
    let captured: boolean | undefined;
    function CheckValue() {
      const { isDev } = useLogin();
      captured = isDev;
      return null;
    }
    render(
      <IsDevProvider>
        <CheckValue />
      </IsDevProvider>,
    );
    return captured;
  }

  test("sets isDev=true when hostname is localhost", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "location");
    Object.defineProperty(window, "location", {
      value: { hostname: "localhost" },
      writable: true,
      configurable: true,
    });
    expect(captureIsDev()).toBe(true);
    if (descriptor) Object.defineProperty(window, "location", descriptor);
  });

  test("sets isDev=true when hostname is 127.0.0.1", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "location");
    Object.defineProperty(window, "location", {
      value: { hostname: "127.0.0.1" },
      writable: true,
      configurable: true,
    });
    expect(captureIsDev()).toBe(true);
    if (descriptor) Object.defineProperty(window, "location", descriptor);
  });

  test("sets isDev=false when hostname is production domain", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "location");
    Object.defineProperty(window, "location", {
      value: { hostname: "beyondlgtm.com" },
      writable: true,
      configurable: true,
    });
    expect(captureIsDev()).toBe(false);
    if (descriptor) Object.defineProperty(window, "location", descriptor);
  });

  test("sets isDev=false when hostname is a non-localhost IP", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "location");
    Object.defineProperty(window, "location", {
      value: { hostname: "192.168.1.1" },
      writable: true,
      configurable: true,
    });
    expect(captureIsDev()).toBe(false);
    if (descriptor) Object.defineProperty(window, "location", descriptor);
  });
});
