import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import "@testing-library/jest-dom/vitest";
import ChallengeLayout from "@/app/(protected)/challenge/[slug]/layout";

describe("Challenge layout — back link", () => {
  test("renders '← Home' link", () => {
    const { container } = render(
      <ChallengeLayout>
        <div data-testid="content">Challenge content</div>
      </ChallengeLayout>,
    );

    const link = container.querySelector("a");
    expect(link?.textContent).toContain("← Home");
  });

  test("'← Home' links to /", () => {
    const { container } = render(
      <ChallengeLayout>
        <div>Content</div>
      </ChallengeLayout>,
    );

    const link = container.querySelector("a");
    expect(link).toHaveAttribute("href", "/");
  });

  test("renders child content", () => {
    const { container } = render(
      <ChallengeLayout>
        <div data-testid="content">Challenge content</div>
      </ChallengeLayout>,
    );

    const content = container.querySelector("[data-testid='content']");
    expect(content).toBeInTheDocument();
    expect(content?.textContent).toContain("Challenge content");
  });

  test("wraps content in max-w-2xl container", () => {
    const { container } = render(
      <ChallengeLayout>
        <div>Content</div>
      </ChallengeLayout>,
    );

    const el = container.querySelector(".max-w-2xl");
    expect(el).toBeInTheDocument();
  });
});
