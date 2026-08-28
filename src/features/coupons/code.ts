import { customAlphabet } from "nanoid";

const randomCouponBody = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);
const couponPattern = /^STAR-[A-HJ-NP-Z2-9]{8}$/;

export function generateCouponCode(): string {
  return `STAR-${randomCouponBody()}`;
}

export function normalizeCouponCode(value: string): string | undefined {
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
  return couponPattern.test(normalized) ? normalized : undefined;
}
