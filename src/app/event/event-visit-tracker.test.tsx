// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventVisitTracker } from "./event-visit-tracker";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("EventVisitTracker", () => {
  it("records one opening with its QR context", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    render(<EventVisitTracker sign="leo" spot="garden-a" />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith("/api/event/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sign: "leo", spot: "garden-a" }),
      keepalive: true,
    });
  });

  it("does not render an error when tracking is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const { container } = render(<EventVisitTracker />);

    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(container.innerHTML).toBe("");
  });
});
