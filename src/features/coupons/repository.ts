import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, redemptions, stores } from "@/db/schema";

export type CouponRedemptionResult = "REDEEMED" | "ALREADY_REDEEMED" | "NOT_FOUND";

export async function findCouponByParticipation(participationId: string) {
  const [coupon] = await db.select().from(coupons).where(eq(coupons.participationId, participationId));
  return coupon;
}

export async function createOrRestoreCoupon(participationId: string, code: string) {
  return db.transaction(async (tx) => {
    const [insertedCoupon] = await tx
      .insert(coupons)
      .values({ participationId, code })
      .onConflictDoNothing({ target: coupons.participationId })
      .returning();
    const [coupon] = insertedCoupon
      ? [insertedCoupon]
      : await tx.select().from(coupons).where(eq(coupons.participationId, participationId));

    if (!coupon) throw new Error("Unable to resolve the coupon.");
    return { coupon, created: Boolean(insertedCoupon) };
  });
}

export async function redeemIssuedCoupon(storeId: string, code: string): Promise<CouponRedemptionResult> {
  return db.transaction(async (tx) => {
    const [coupon] = await tx
      .update(coupons)
      .set({ status: "REDEEMED", redeemedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(coupons.code, code), eq(coupons.status, "ISSUED")))
      .returning();

    if (!coupon) {
      const [existingCoupon] = await tx.select({ id: coupons.id }).from(coupons).where(eq(coupons.code, code));
      return existingCoupon ? "ALREADY_REDEEMED" : "NOT_FOUND";
    }

    await tx.insert(redemptions).values({ couponId: coupon.id, storeId });
    return "REDEEMED";
  });
}

export type CouponRedemptionDetails =
  | { status: "REDEEMED"; storeName: string; redeemedAt: Date }
  | { status: "ALREADY_REDEEMED"; storeName: string; redeemedAt: Date }
  | { status: "NOT_FOUND" };

export async function redeemIssuedCouponWithDetails(storeId: string, code: string): Promise<CouponRedemptionDetails> {
  return db.transaction(async (tx) => {
    const now = new Date();
    const [coupon] = await tx
      .update(coupons)
      .set({ status: "REDEEMED", redeemedAt: now, updatedAt: now })
      .where(and(eq(coupons.code, code), eq(coupons.status, "ISSUED")))
      .returning();

    if (coupon) {
      const [redemption] = await tx.insert(redemptions).values({ couponId: coupon.id, storeId, redeemedAt: now }).returning();
      const [store] = await tx.select({ name: stores.name }).from(stores).where(eq(stores.id, storeId));
      if (!store) throw new Error("Store disappeared during redemption.");
      return { status: "REDEEMED", storeName: store.name, redeemedAt: redemption.redeemedAt };
    }

    const [existing] = await tx
      .select({ storeName: stores.name, redeemedAt: redemptions.redeemedAt })
      .from(coupons)
      .innerJoin(redemptions, eq(redemptions.couponId, coupons.id))
      .innerJoin(stores, eq(stores.id, redemptions.storeId))
      .where(eq(coupons.code, code));
    return existing ? { status: "ALREADY_REDEEMED", ...existing } : { status: "NOT_FOUND" };
  });
}

export async function findRecentStoreRedemptions(storeId: string, limit = 20) {
  return db
    .select({ code: coupons.code, redeemedAt: redemptions.redeemedAt })
    .from(redemptions)
    .innerJoin(coupons, eq(redemptions.couponId, coupons.id))
    .where(eq(redemptions.storeId, storeId))
    .orderBy(desc(redemptions.redeemedAt))
    .limit(limit);
}
