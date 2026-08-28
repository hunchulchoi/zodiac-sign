import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, participations, redemptions } from "@/db/schema";

export async function getEventReport(eventId: string) {
  const [participationTotal] = await db
    .select({ value: count() })
    .from(participations)
    .where(eq(participations.eventId, eventId));
  const [couponTotal] = await db
    .select({ value: count() })
    .from(coupons)
    .innerJoin(participations, eq(coupons.participationId, participations.id))
    .where(eq(participations.eventId, eventId));
  const [redemptionTotal] = await db
    .select({ value: count() })
    .from(redemptions)
    .innerJoin(coupons, eq(redemptions.couponId, coupons.id))
    .innerJoin(participations, eq(coupons.participationId, participations.id))
    .where(eq(participations.eventId, eventId));
  const bySign = await db
    .select({ sign: participations.sign, total: count() })
    .from(participations)
    .where(eq(participations.eventId, eventId))
    .groupBy(participations.sign);
  const byHour = await db
    .select({ hour: sql<string>`to_char(${participations.createdAt}, 'HH24')`, total: count() })
    .from(participations)
    .where(eq(participations.eventId, eventId))
    .groupBy(sql`to_char(${participations.createdAt}, 'HH24')`);

  return {
    participations: participationTotal?.value ?? 0,
    coupons: couponTotal?.value ?? 0,
    redemptions: redemptionTotal?.value ?? 0,
    bySign,
    byHour,
  };
}
