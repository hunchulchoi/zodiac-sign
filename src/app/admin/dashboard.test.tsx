// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DashboardStats } from "@/features/reporting/service";
import { Dashboard } from "./dashboard";

const initial: DashboardStats = {
  totals: { participants: 0, issued: 0, redeemed: 0, remaining: 0 },
  zodiac: [], hourly: [], stores: [], updatedAt: "2026-08-28T00:00:00.000Z",
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("admin dashboard polling", () => {
  it("aborts an overlapping request and ignores its stale response", async () => {
    vi.useFakeTimers();
    const pending: Array<{ signal: AbortSignal; resolve: (response: Response) => void }> = [];
    vi.stubGlobal("fetch", vi.fn((_url: string, options: RequestInit) => new Promise<Response>((resolve) => pending.push({ signal: options.signal as AbortSignal, resolve }))));
    render(<Dashboard initialStats={initial} />);

    await act(() => vi.advanceTimersByTimeAsync(15_000));
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(pending).toHaveLength(2);
    expect(pending[0].signal.aborted).toBe(true);

    await act(async () => {
      pending[1].resolve(new Response(JSON.stringify({ ...initial, totals: { ...initial.totals, participants: 2 } }), { status: 200 }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("2")).toBeTruthy();
    await act(async () => {
      pending[0].resolve(new Response(JSON.stringify({ ...initial, totals: { ...initial.totals, participants: 1 } }), { status: 200 }));
      await Promise.resolve();
    });
    expect(screen.queryByText("1")).toBeNull();
  });

  it("ignores an older response whose JSON finishes after a newer refresh", async () => {
    vi.useFakeTimers();
    let resolveOldJson!: (value: DashboardStats) => void;
    const oldJson = new Promise<DashboardStats>((resolve) => { resolveOldJson = resolve; });
    const responses = [
      { ok: true, json: () => oldJson },
      { ok: true, json: async () => ({ ...initial, totals: { ...initial.totals, participants: 2 } }) },
    ];
    vi.stubGlobal("fetch", vi.fn(async () => responses.shift() as Response));
    render(<Dashboard initialStats={initial} />);

    await act(() => vi.advanceTimersByTimeAsync(15_000));
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    await act(() => Promise.resolve());
    expect(screen.getByText("2")).toBeTruthy();
    await act(async () => { resolveOldJson({ ...initial, totals: { ...initial.totals, participants: 1 } }); });
    expect(screen.queryByText("1")).toBeNull();
  });
});
