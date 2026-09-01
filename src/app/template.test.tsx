// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import RootTemplate from "./template";

describe("RootTemplate", () => {
  afterEach(cleanup);

  it("wraps children in root route transition container", () => {
    const { container } = render(
      <RootTemplate>
        <div data-testid="child">Root Content</div>
      </RootTemplate>
    );

    const wrapper = container.querySelector(".root-route-transition");
    expect(wrapper).toBeTruthy();
    expect(screen.getByTestId("child").textContent).toBe("Root Content");
  });
});
