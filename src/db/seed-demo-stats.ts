import { like, eq } from "drizzle-orm";
import { db, pool } from "./client";
import { coupons, eventPageViews, events, participations, redemptions, stores, users } from "./schema";
import { buildDemoStats, DEMO_STATS_PREFIX } from "./demo-stats";
import { EVENT_SLUG } from "./seed";

process.loadEnvFile(".env");

export async function seedDemoStats() {
  const [event] = await db.select({ id: events.id }).from(events).where(eq(events.slug, EVENT_SLUG));
  if (!event) throw new Error(`Event not found: ${EVENT_SLUG}`);
  const activeStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.isActive, true));
  if (!activeStores.length) throw new Error("At least one active store is required.");
  const data = buildDemoStats();

  await db.transaction(async (tx) => {
    await tx.delete(eventPageViews).where(like(eventPageViews.spot, `${DEMO_STATS_PREFIX}%`));
    await tx.delete(users).where(like(users.identityKey, `${DEMO_STATS_PREFIX}%`));

    await tx.insert(users).values(data.participants.map((row) => ({
      id: row.userId,
      identityKey: row.identityKey,
      provider: "stats-demo",
      createdAt: row.createdAt,
      updatedAt: row.createdAt,
    })));
    await tx.insert(participations).values(data.participants.map((row) => ({
      id: row.participationId,
      eventId: event.id,
      userId: row.userId,
      sign: row.sign,
      wish: row.wish,
      spot: row.spot,
      createdAt: row.createdAt,
      updatedAt: row.createdAt,
    })));
    await tx.insert(coupons).values(data.coupons.map((row) => {
      const redeemed = data.redemptions.some((redemption) => redemption.couponId === row.id);
      const redeemedAt = data.redemptions.find((redemption) => redemption.couponId === row.id)?.redeemedAt ?? null;
      return {
        ...row,
        status: redeemed ? "REDEEMED" as const : "ISSUED" as const,
        redeemedAt,
        createdAt: row.issuedAt,
        updatedAt: redeemedAt ?? row.issuedAt,
      };
    }));
    await tx.insert(redemptions).values(data.redemptions.map((row, index) => ({
      ...row,
      storeId: activeStores[index % activeStores.length].id,
      createdAt: row.redeemedAt,
      updatedAt: row.redeemedAt,
    })));
    await tx.insert(eventPageViews).values(data.views.map((row) => ({ ...row, eventId: event.id })));
  });

  return { participants: data.participants.length, issued: data.coupons.length, redeemed: data.redemptions.length, visits: data.views.length };
}

if (process.argv[1]?.endsWith("/seed-demo-stats.ts")) {
  seedDemoStats()
    .then((result) => console.log(JSON.stringify(result)))
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => pool.end());
}
