// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoBanner } from "./demo-banner";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("DemoBanner", () => {
  it("warns visitors that the event flow is a demo", () => {
    render(<DemoBanner />);

    expect(screen.getByRole("status").textContent).toContain("데모 페이지");
  });

  it("stays dismissed on later event screens in the same browser", () => {
    const { unmount } = render(<DemoBanner />);
    fireEvent.click(screen.getByRole("button", { name: "데모 안내 닫기" }));
    unmount();

    render(<DemoBanner />);

    expect(screen.queryByRole("status")).toBeNull();
  });
});
