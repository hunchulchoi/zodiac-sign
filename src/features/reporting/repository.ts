import { and, count, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { coupons, eventPageViews, participations, redemptions, stores } from "@/db/schema";

export type ReportRange = { from: Date; toExclusive: Date };

export async function getEventReport(eventId: string, range?: ReportRange) {
  const participationWhere = and(
    eq(participations.eventId, eventId),
    range ? gte(participations.createdAt, range.from) : undefined,
    range ? lt(participations.createdAt, range.toExclusive) : undefined,
  );
  const visitWhere = and(
    eq(eventPageViews.eventId, eventId),
    range ? gte(eventPageViews.viewedAt, range.from) : undefined,
    range ? lt(eventPageViews.viewedAt, range.toExclusive) : undefined,
  );
  const couponIssuedWhere = and(
    eq(participations.eventId, eventId),
    range ? gte(coupons.issuedAt, range.from) : undefined,
    range ? lt(coupons.issuedAt, range.toExclusive) : undefined,
  );
  const redemptionWhere = and(
    eq(participations.eventId, eventId),
    range ? gte(redemptions.redeemedAt, range.from) : undefined,
    range ? lt(redemptions.redeemedAt, range.toExclusive) : undefined,
  );
  return db.transaction(async (tx) => {
    const [participationTotal] = await tx.select({ value: count() }).from(participations).where(participationWhere);
    const [couponTotal] = await tx
      .select({ value: count() })
      .from(coupons)
      .innerJoin(participations, eq(coupons.participationId, participations.id))
      .where(participationWhere);
    const [redemptionTotal] = await tx
      .select({ value: count() })
      .from(redemptions)
      .innerJoin(coupons, eq(redemptions.couponId, coupons.id))
      .innerJoin(participations, eq(coupons.participationId, participations.id))
      .where(participationWhere);
    const bySign = await tx
      .select({ sign: participations.sign, count: count() })
      .from(participations)
      .where(participationWhere)
      .groupBy(participations.sign);
    const participationHour = sql<number>`extract(hour from timezone('Asia/Seoul', ${participations.createdAt}))::int`;
    const byHourParticipations = await tx
      .select({ hour: participationHour, count: count() })
      .from(participations)
      .where(participationWhere)
      .groupBy(participationHour);
    const visitHour = sql<number>`extract(hour from timezone('Asia/Seoul', ${eventPageViews.viewedAt}))::int`;
    const byHourVisits = await tx
      .select({ hour: visitHour, count: count() })
      .from(eventPageViews)
      .where(visitWhere)
      .groupBy(visitHour);
    const issuedHour = sql<number>`extract(hour from timezone('Asia/Seoul', ${coupons.issuedAt}))::int`;
    const byHourCouponsIssued = await tx
      .select({ hour: issuedHour, count: count() })
      .from(coupons)
      .innerJoin(participations, eq(coupons.participationId, participations.id))
      .where(couponIssuedWhere)
      .groupBy(issuedHour);
    const redeemedHour = sql<number>`extract(hour from timezone('Asia/Seoul', ${redemptions.redeemedAt}))::int`;
    const byHourCouponsRedeemed = await tx
      .select({ hour: redeemedHour, count: count() })
      .from(redemptions)
      .innerJoin(coupons, eq(redemptions.couponId, coupons.id))
      .innerJoin(participations, eq(coupons.participationId, participations.id))
      .where(redemptionWhere)
      .groupBy(redeemedHour);
    const byStore = await tx
      .select({
        id: stores.id,
        name: stores.name,
        redeemed: sql<number>`count(${redemptions.id}) filter (where ${participations.eventId} = ${eventId}${range ? sql` and ${participations.createdAt} >= ${range.from} and ${participations.createdAt} < ${range.toExclusive}` : sql``})::int`,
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
      byHourVisits,
      byHourParticipations,
      byHourCouponsIssued,
      byHourCouponsRedeemed,
      byStore,
    };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}
