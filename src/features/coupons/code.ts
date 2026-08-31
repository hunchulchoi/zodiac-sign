import { customAlphabet } from "nanoid";

const randomCouponBody = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);
const couponPattern = /^STAR-[A-HJ-NP-Z2-9]{8}$/;

export function generateCouponCode(): string {
  return `STAR-${randomCouponBody()}`;
}

export function normalizeCouponCode(value: string): string | undefined {
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
  const grouped = normalized.match(/^STAR-([A-HJ-NP-Z2-9]{4})-?([A-HJ-NP-Z2-9]{4})$/);
  const compact = grouped ? `STAR-${grouped[1]}${grouped[2]}` : normalized;
  return couponPattern.test(compact) ? compact : undefined;
}

export function formatCouponCode(value: string): string {
  const normalized = normalizeCouponCode(value);
  if (!normalized) return value;
  return `${normalized.slice(0, 9)}-${normalized.slice(9)}`;
}

export function formatCouponCodeInput(value: string): string {
  const body = value.toUpperCase().replace(/^STAR-?/, "").replace(/[^A-HJ-NP-Z2-9]/g, "").slice(0, 8);
  return `STAR-${body.slice(0, 4)}${body.length > 4 ? `-${body.slice(4)}` : ""}`;
}
