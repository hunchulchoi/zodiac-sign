import { getEventReport, type ReportRange } from "./repository";
import { ZODIAC_SIGNS } from "@/features/zodiac/catalog";

export async function getDashboardStats(eventId: string, range?: ReportRange) {
  const report = await getEventReport(eventId, range);
  const signCounts = new Map(report.bySign.map((row) => [row.sign, row.count]));
  const hourCounts = new Map(report.byHour.map((row) => [Number(row.hour), row.count]));

  return {
    totals: {
      participants: report.participants,
      issued: report.issued,
      redeemed: report.redeemed,
      remaining: report.issued - report.redeemed,
    },
    zodiac: ZODIAC_SIGNS.map((sign) => ({ sign: sign.slug, name: sign.koreanName, color: sign.accentColor, count: signCounts.get(sign.slug) ?? 0 })),
    hourly: Array.from({ length: 24 }, (_, hour) => ({ hour, count: hourCounts.get(hour) ?? 0 })),
    stores: report.byStore,
    updatedAt: new Date().toISOString(),
  };
}

export type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;
