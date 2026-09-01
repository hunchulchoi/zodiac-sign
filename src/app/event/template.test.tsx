// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import EventTemplate from "./template";

describe("EventTemplate", () => {
  afterEach(cleanup);

  it("wraps children in event route transition container", () => {
    const { container } = render(
      <EventTemplate>
        <div data-testid="child">Event Content</div>
      </EventTemplate>
    );

    const wrapper = container.querySelector(".event-route-transition");
    expect(wrapper).toBeTruthy();
    expect(screen.getByTestId("child").textContent).toBe("Event Content");
  });
});
