import { describe, expect, it } from "vitest";
import { buildDemoStats, DEMO_STATS_PREFIX } from "./demo-stats";

describe("demo statistics fixture", () => {
  it("creates a varied, internally linked 50-day reporting dataset", () => {
    const data = buildDemoStats();

    expect(data.participants).toHaveLength(240);
    expect(data.coupons).toHaveLength(210);
    expect(data.redemptions).toHaveLength(128);
    expect(data.views).toHaveLength(520);
    expect(new Set(data.participants.map((row) => row.sign))).toHaveLength(12);
    expect(new Set(data.participants.map((row) => row.sign).map((sign) => data.participants.filter((row) => row.sign === sign).length)).size).toBeGreaterThan(5);
    expect(new Set(data.participants.map((row) => row.createdAt.getUTCHours())).size).toBeGreaterThan(6);
    expect(data.participants.every((row) => row.identityKey.startsWith(DEMO_STATS_PREFIX))).toBe(true);
    expect(data.coupons.every((row) => data.participants.some((participant) => participant.participationId === row.participationId))).toBe(true);
    expect(data.redemptions.every((row) => data.coupons.some((coupon) => coupon.id === row.couponId))).toBe(true);
  });
});
