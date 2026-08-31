import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, participations, users } from "@/db/schema";
import { generateCouponCode, normalizeCouponCode } from "./code";
import { createOrRestoreCoupon, findCouponByParticipation, findRecentStoreRedemptions, redeemIssuedCouponWithDetails } from "./repository";

export class CouponServiceError extends Error {
  constructor(public code: "NOT_FOUND" | "INVALID_CODE", message: string) { super(message); }
}

async function ownsParticipation(participationId: string, identityKey: string) {
  const [owned] = await db
    .select({ id: participations.id })
    .from(participations)
    .innerJoin(users, eq(users.id, participations.userId))
    .where(and(eq(participations.id, participationId), eq(users.identityKey, identityKey)));
  return Boolean(owned);
}

export async function issueCoupon(participationId: string, identityKey: string) {
  if (!(await ownsParticipation(participationId, identityKey))) throw new CouponServiceError("NOT_FOUND", "Participation not found.");
  const existing = await db.query.coupons.findFirst({ where: eq(coupons.participationId, participationId) });
  if (existing) return { coupon: existing, created: false };

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try { return await createOrRestoreCoupon(participationId, generateCouponCode()); }
    catch (error) {
      if ((error as { code?: string }).code !== "23505" || attempt === 4) throw error;
    }
  }
  throw new Error("Coupon issuance failed.");
}

export async function getOwnedCouponStatus(participationId: string, identityKey: string) {
  if (!(await ownsParticipation(participationId, identityKey))) throw new CouponServiceError("NOT_FOUND", "Participation not found.");
  return (await findCouponByParticipation(participationId))?.status ?? null;
}

export async function redeemCoupon(storeId: string, rawCode: string) {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { status: "NOT_FOUND" as const };
  return redeemIssuedCouponWithDetails(storeId, code);
}

export async function listRecentStoreRedemptions(storeId: string) {
  return findRecentStoreRedemptions(storeId, 20);
}
