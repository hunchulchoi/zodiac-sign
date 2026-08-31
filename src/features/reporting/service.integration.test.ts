import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, eventPageViews, events, participations, redemptions, stores, users } from "@/db/schema";

const eventId = randomUUID();
const userIds = [randomUUID(), randomUUID(), randomUUID()];
const participationIds = [randomUUID(), randomUUID(), randomUUID()];
const couponIds = [randomUUID(), randomUUID(), randomUUID()];
const storeIds = [randomUUID(), randomUUID()];

beforeAll(async () => {
  await db.insert(events).values({ id: eventId, slug: `report-${eventId}`, name: "Report test", startsAt: new Date("2026-11-12T00:00:00Z"), endsAt: new Date("2026-12-31T23:59:59Z"), isActive: false, zodiacContent: [] });
  await db.insert(users).values(userIds.map((id, index) => ({ id, identityKey: `report-${eventId}-${index}`, provider: "test" })));
  await db.insert(participations).values([
    { id: participationIds[0], eventId, userId: userIds[0], sign: "aries", wish: "첫 소원", createdAt: new Date("2026-11-12T00:10:00Z") },
    { id: participationIds[1], eventId, userId: userIds[1], sign: "aries", wish: "둘 소원", createdAt: new Date("2026-11-12T00:40:00Z") },
    { id: participationIds[2], eventId, userId: userIds[2], sign: "taurus", wish: "셋 소원", createdAt: new Date("2026-11-12T15:05:00Z") },
  ]);
  await db.insert(eventPageViews).values([
    { eventId, sign: "aries", viewedAt: new Date("2026-11-12T00:05:00Z") },
    { eventId, sign: "aries", viewedAt: new Date("2026-11-12T00:06:00Z") },
    { eventId, sign: "taurus", viewedAt: new Date("2026-11-12T15:00:00Z") },
  ]);
  const issuedAt = ["2026-11-12T00:20:00Z", "2026-11-12T01:10:00Z", "2026-11-12T15:10:00Z"];
  await db.insert(coupons).values(couponIds.map((id, index) => ({ id, participationId: participationIds[index], code: `STAR-RPT${index}ABCD`, status: index === 0 ? "REDEEMED" as const : "ISSUED" as const, issuedAt: new Date(issuedAt[index]), redeemedAt: index === 0 ? new Date("2026-11-12T01:00:00Z") : null })));
  const pinHash = await bcrypt.hash("2468", 4);
  await db.insert(stores).values([
    { id: storeIds[0], slug: `report-a-${eventId}`, name: "별빛 카페", pinHash },
    { id: storeIds[1], slug: `report-b-${eventId}`, name: "달빛 상점", pinHash },
  ]);
  await db.insert(redemptions).values({ couponId: couponIds[0], storeId: storeIds[0], redeemedAt: new Date("2026-11-12T01:00:00Z") });
});

afterAll(async () => {
  await db.delete(redemptions).where(inArray(redemptions.couponId, couponIds));
  await db.delete(coupons).where(inArray(coupons.id, couponIds));
  await db.delete(participations).where(inArray(participations.id, participationIds));
  await db.delete(stores).where(inArray(stores.id, storeIds));
  await db.delete(users).where(inArray(users.id, userIds));
  await db.delete(events).where(inArray(events.id, [eventId]));
});

describe("dashboard reporting", () => {
  it("returns live totals and complete zero-filled groups in Seoul time", async () => {
    const { getDashboardStats } = await import("./service");
    const stats = await getDashboardStats(eventId);

    expect(stats.totals).toEqual({ participants: 3, issued: 3, redeemed: 1, remaining: 2 });
    expect(stats.zodiac.find((row) => row.sign === "aries")?.count).toBe(2);
    expect(stats.zodiac.find((row) => row.sign === "gemini")?.count).toBe(0);
    expect(stats.hourly).toHaveLength(24);
    expect(stats.hourly.find((row) => row.hour === 9)).toEqual({ hour: 9, visits: 2, participations: 2, couponsIssued: 1, couponsRedeemed: 0 });
    expect(stats.hourly.find((row) => row.hour === 10)).toEqual({ hour: 10, visits: 0, participations: 0, couponsIssued: 1, couponsRedeemed: 1 });
    expect(stats.hourly.find((row) => row.hour === 0)).toEqual({ hour: 0, visits: 1, participations: 1, couponsIssued: 1, couponsRedeemed: 0 });
    expect(stats.stores).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: storeIds[0], redeemed: 1 }),
      expect.objectContaining({ id: storeIds[1], redeemed: 0 }),
    ]));
  });

  it("limits every dashboard aggregate to the selected Seoul date range", async () => {
    const { getDashboardStats } = await import("./service");
    const stats = await getDashboardStats(eventId, {
      from: new Date("2026-11-11T15:00:00.000Z"),
      toExclusive: new Date("2026-11-12T15:00:00.000Z"),
    });

    expect(stats.totals).toEqual({ participants: 2, issued: 2, redeemed: 1, remaining: 1 });
    expect(stats.zodiac.find((row) => row.sign === "aries")?.count).toBe(2);
    expect(stats.zodiac.find((row) => row.sign === "taurus")?.count).toBe(0);
    expect(stats.hourly.find((row) => row.hour === 9)).toEqual({ hour: 9, visits: 2, participations: 2, couponsIssued: 1, couponsRedeemed: 0 });
    expect(stats.hourly.find((row) => row.hour === 10)).toEqual({ hour: 10, visits: 0, participations: 0, couponsIssued: 1, couponsRedeemed: 1 });
    expect(stats.hourly.find((row) => row.hour === 0)).toEqual({ hour: 0, visits: 0, participations: 0, couponsIssued: 0, couponsRedeemed: 0 });
    expect(stats.stores.find((row) => row.id === storeIds[0])?.redeemed).toBe(1);
  });
});
