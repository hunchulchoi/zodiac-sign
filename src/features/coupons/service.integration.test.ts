import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, events, participations, redemptions, stores, users } from "@/db/schema";

const eventId = randomUUID();
const ownerId = randomUUID();
const participationId = randomUUID();
const storeAId = randomUUID();
const storeBId = randomUUID();
const ownerIdentity = `coupon-owner-${randomUUID()}`;

beforeAll(async () => {
  await db.insert(events).values({ id: eventId, slug: `coupon-${eventId}`, name: "Coupon test", startsAt: new Date("2026-08-01T00:00:00Z"), endsAt: new Date("2026-12-31T23:59:59Z"), isActive: false, zodiacContent: [] });
  await db.insert(users).values({ id: ownerId, identityKey: ownerIdentity, provider: "test" });
  await db.insert(participations).values({ id: participationId, eventId, userId: ownerId, sign: "aries", wish: "행복" });
  const pinHash = await bcrypt.hash("2468", 4);
  await db.insert(stores).values([
    { id: storeAId, slug: `store-a-${storeAId}`, name: "별빛 카페", pinHash },
    { id: storeBId, slug: `store-b-${storeBId}`, name: "달빛 상점", pinHash },
  ]);
});

afterAll(async () => {
  const coupon = await db.query.coupons.findFirst({ where: eq(coupons.participationId, participationId) });
  if (coupon) await db.delete(redemptions).where(eq(redemptions.couponId, coupon.id));
  await db.delete(coupons).where(eq(coupons.participationId, participationId));
  await db.delete(participations).where(eq(participations.id, participationId));
  await db.delete(stores).where(eq(stores.id, storeAId));
  await db.delete(stores).where(eq(stores.id, storeBId));
  await db.delete(users).where(eq(users.id, ownerId));
  await db.delete(events).where(eq(events.id, eventId));
});

describe("coupon service", () => {
  it("issues once for the owner and rejects another identity", async () => {
    const { getOwnedCouponStatus, issueCoupon } = await import("./service");
    const first = await issueCoupon(participationId, ownerIdentity);
    const restored = await issueCoupon(participationId, ownerIdentity);

    expect(first.created).toBe(true);
    expect(restored.created).toBe(false);
    expect(restored.coupon.id).toBe(first.coupon.id);
    expect(await getOwnedCouponStatus(participationId, ownerIdentity)).toBe("ISSUED");
    await expect(getOwnedCouponStatus(participationId, "another-identity")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(issueCoupon(participationId, "another-identity")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("allows exactly one concurrent redemption and reports the original store", async () => {
    const { issueCoupon, listRecentStoreRedemptions, redeemCoupon } = await import("./service");
    const { coupon } = await issueCoupon(participationId, ownerIdentity);
    const results = await Promise.all([
      redeemCoupon(storeAId, coupon.code),
      redeemCoupon(storeBId, coupon.code),
    ]);

    expect(results.filter((result) => result.status === "REDEEMED")).toHaveLength(1);
    expect(results.filter((result) => result.status === "ALREADY_REDEEMED")).toHaveLength(1);
    const used = results.find((result) => result.status === "ALREADY_REDEEMED");
    expect(used).toMatchObject({ storeName: expect.stringMatching(/별빛 카페|달빛 상점/) });
    expect(await db.$count(redemptions, eq(redemptions.couponId, coupon.id))).toBe(1);
    const winningStoreId = results[0].status === "REDEEMED" ? storeAId : storeBId;
    expect(await listRecentStoreRedemptions(winningStoreId)).toEqual([
      expect.objectContaining({ code: coupon.code, redeemedAt: expect.any(Date) }),
    ]);
  });
});
