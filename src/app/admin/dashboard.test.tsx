// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  it("renders zodiac participation and the four hourly funnel series as accessible charts", () => {
    const chartStats: DashboardStats = {
      ...initial,
      totals: { participants: 3, issued: 3, redeemed: 1, remaining: 2 },
      zodiac: [
        { sign: "aries", name: "양자리", color: "#f97316", count: 2 },
        { sign: "taurus", name: "황소자리", color: "#84cc16", count: 1 },
      ],
      hourly: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        visits: hour === 9 ? 10 : 0,
        participations: hour === 9 ? 6 : 0,
        couponsIssued: hour === 9 ? 4 : 0,
        couponsRedeemed: hour === 9 ? 2 : 0,
      })),
    };

    render(<Dashboard initialStats={chartStats} initialRange={{ from: "2026-11-12", to: "2026-12-31" }} />);

    expect(screen.getByRole("group", { name: "별자리별 참여 파이 그래프: 총 3건" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "시간대별 접속·참여·쿠폰 발급·쿠폰 사용 막대그래프: 최대 10건" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "09시 접속 10건, 참여 6건, 쿠폰 발급 4건, 쿠폰 사용 2건" })).toBeTruthy();
    for (const label of ["접속", "참여", "쿠폰 발급", "쿠폰 사용"]) expect(screen.getByText(label, { selector: ".hour-legend span" })).toBeTruthy();
    expect(screen.getByText("66.7%")).toBeTruthy();
    expect(screen.getByText("적용 기간: 2026-11-12 00:00 ~ 2026-12-31 23:59 (KST, 종료일 포함)")).toBeTruthy();
  });

  it("shows zodiac and hourly summaries on hover and keyboard focus", () => {
    const chartStats: DashboardStats = {
      ...initial,
      totals: { participants: 3, issued: 2, redeemed: 1, remaining: 1 },
      zodiac: [
        { sign: "aries", name: "양자리", color: "#f97316", count: 2 },
        { sign: "taurus", name: "황소자리", color: "#84cc16", count: 1 },
      ],
      hourly: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        visits: hour === 14 ? 12 : 0,
        participations: hour === 14 ? 8 : 0,
        couponsIssued: hour === 14 ? 6 : 0,
        couponsRedeemed: hour === 14 ? 3 : 0,
      })),
    };
    render(<Dashboard initialStats={chartStats} />);

    const aries = screen.getByRole("button", { name: "양자리 참여 2건 66.7%" });
    fireEvent.mouseEnter(aries);
    expect(screen.getByRole("tooltip").textContent).toContain("양자리 · 참여 2건 · 66.7%");
    fireEvent.mouseLeave(aries);
    expect(screen.queryByRole("tooltip")).toBeNull();

    const hour = screen.getByRole("button", { name: "14시 접속 12건, 참여 8건, 쿠폰 발급 6건, 쿠폰 사용 3건" });
    fireEvent.focus(hour);
    expect(screen.getByRole("tooltip").textContent).toContain("14시");
    expect(screen.getByRole("tooltip").textContent).toContain("접속 12");
    expect(screen.getByRole("tooltip").textContent).toContain("쿠폰 사용 3");
    fireEvent.blur(hour);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("reloads every aggregate for the submitted date range", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(initial), { status: 200 })));
    render(<Dashboard initialStats={initial} initialRange={{ from: "2026-11-12", to: "2026-12-31" }} />);

    fireEvent.change(screen.getByLabelText("시작일"), { target: { value: "2026-11-20" } });
    fireEvent.change(screen.getByLabelText("종료일"), { target: { value: "2026-11-27" } });
    expect(screen.getByText("기간이 변경되었습니다. 조회를 눌러 적용해 주세요.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "조회" }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      "/api/admin/stats?from=2026-11-20&to=2026-11-27",
      expect.objectContaining({ cache: "no-store" }),
    ));
  });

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
