import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, redemptions } from "@/db/schema";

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
