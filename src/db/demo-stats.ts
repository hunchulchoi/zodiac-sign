import { randomUUID } from "node:crypto";

export const DEMO_STATS_PREFIX = "stats-demo-2026";

const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const SIGN_WEIGHTS = [32, 25, 21, 18, 28, 16, 23, 14, 20, 12, 19, 12];
const PEAK_HOURS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const WEIGHTED_SIGNS = SIGNS.flatMap((sign, index) => Array.from({ length: SIGN_WEIGHTS[index] }, () => sign));

function seoulTime(dayOffset: number, hour: number, minute: number) {
  return new Date(Date.UTC(2026, 10, 12 + dayOffset, hour - 9, minute));
}

export function buildDemoStats() {
  const participants = Array.from({ length: 240 }, (_, index) => {
    const dayOffset = index % 50;
    const hour = PEAK_HOURS[(index + Math.floor(index / 10)) % PEAK_HOURS.length];
    const createdAt = seoulTime(dayOffset, hour, (index * 13) % 60);
    return {
      userId: randomUUID(),
      participationId: randomUUID(),
      identityKey: `${DEMO_STATS_PREFIX}-user-${String(index + 1).padStart(3, "0")}`,
      sign: WEIGHTED_SIGNS[index],
      wish: ["건강하고 행복한 한 해", "새로운 도전을 시작할 용기", "소중한 사람과 따뜻한 시간", "바라는 일이 이루어지는 연말"][index % 4],
      spot: `${DEMO_STATS_PREFIX}-spot-${(index % 4) + 1}`,
      createdAt,
    };
  });

  const coupons = participants.slice(0, 210).map((participant, index) => ({
    id: randomUUID(),
    participationId: participant.participationId,
    code: `DEMO-${(index + 1).toString(36).toUpperCase().padStart(4, "0")}-${((index + 1) * 7919).toString(36).toUpperCase().slice(-4).padStart(4, "0")}`,
    issuedAt: new Date(participant.createdAt.getTime() + 2 * 60_000),
  }));

  const redemptions = coupons.slice(0, 128).map((coupon, index) => ({
    id: randomUUID(),
    couponId: coupon.id,
    redeemedAt: new Date(coupon.issuedAt.getTime() + (25 + (index % 150)) * 60_000),
  }));

  const views = Array.from({ length: 520 }, (_, index) => {
    const dayOffset = index % 50;
    const hour = PEAK_HOURS[(index * 3 + Math.floor(index / 9)) % PEAK_HOURS.length];
    return {
      id: randomUUID(),
      sign: SIGNS[index % SIGNS.length],
      spot: `${DEMO_STATS_PREFIX}-spot-${(index % 6) + 1}`,
      viewedAt: seoulTime(dayOffset, hour, (index * 11) % 60),
    };
  });

  return { participants, coupons, redemptions, views };
}
