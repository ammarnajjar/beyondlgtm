import { cleanup, render } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { JsonLd, siteUrl } from "./seo";

describe("siteUrl", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
  });

  test("returns fallback when env is not set", () => {
    expect(siteUrl()).toBe("https://beyondlgtm.najjarammar.workers.dev");
  });

  test("returns env value when set", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://beyondlgtm.com");
    expect(siteUrl()).toBe("https://beyondlgtm.com");
  });
});

describe("JsonLd", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  test("renders script tag with application/ld+json type", () => {
    render(<JsonLd data={{ "@context": "https://schema.org", "@type": "Organization" }} />);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script).toBeInTheDocument();
  });

  test("renders correct JSON-LD content", () => {
    const data = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BeyondLGTM",
    };
    render(<JsonLd data={data} />);
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].innerHTML)).toEqual(data);
  });

  test("escapes less-than characters to prevent XSS", () => {
    const data = {
      name: "<script>alert('xss')</script>",
    };
    render(<JsonLd data={data} />);
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    const html = scripts[0].innerHTML;
    expect(html).toContain("\\u003c");
    expect(html).not.toContain("<script>");
  });

  test("renders empty object as valid JSON", () => {
    render(<JsonLd data={{}} />);
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].innerHTML)).toEqual({});
  });
});
