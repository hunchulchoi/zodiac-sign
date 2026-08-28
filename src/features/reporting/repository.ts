import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, participations, redemptions, stores } from "@/db/schema";

export async function getEventReport(eventId: string) {
  return db.transaction(async (tx) => {
    const [participationTotal] = await tx.select({ value: count() }).from(participations).where(eq(participations.eventId, eventId));
    const [couponTotal] = await tx
      .select({ value: count() })
      .from(coupons)
      .innerJoin(participations, eq(coupons.participationId, participations.id))
      .where(eq(participations.eventId, eventId));
    const [redemptionTotal] = await tx
      .select({ value: count() })
      .from(redemptions)
      .innerJoin(coupons, eq(redemptions.couponId, coupons.id))
      .innerJoin(participations, eq(coupons.participationId, participations.id))
      .where(eq(participations.eventId, eventId));
    const bySign = await tx
      .select({ sign: participations.sign, count: count() })
      .from(participations)
      .where(eq(participations.eventId, eventId))
      .groupBy(participations.sign);
    const seoulHour = sql<number>`extract(hour from timezone('Asia/Seoul', ${participations.createdAt}))::int`;
    const byHour = await tx
      .select({ hour: seoulHour, count: count() })
      .from(participations)
      .where(eq(participations.eventId, eventId))
      .groupBy(seoulHour);
    const byStore = await tx
      .select({
        id: stores.id,
        name: stores.name,
        redeemed: sql<number>`count(${redemptions.id}) filter (where ${participations.eventId} = ${eventId})::int`,
      })
      .from(stores)
      .leftJoin(redemptions, eq(redemptions.storeId, stores.id))
      .leftJoin(coupons, eq(redemptions.couponId, coupons.id))
      .leftJoin(participations, eq(coupons.participationId, participations.id))
      .where(eq(stores.isActive, true))
      .groupBy(stores.id, stores.name)
      .orderBy(stores.name);

    return {
      participants: participationTotal?.value ?? 0,
      issued: couponTotal?.value ?? 0,
      redeemed: redemptionTotal?.value ?? 0,
      bySign,
      byHour,
      byStore,
    };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}
