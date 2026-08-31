import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { findActiveAdminById, findActiveEvent } from "@/features/admin/repository";
import { ADMIN_SESSION_COOKIE, readAdminSession } from "@/features/admin/session";
import { getDashboardStats } from "@/features/reporting/service";

const DAY_MS = 24 * 60 * 60 * 1000;
const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000;

function seoulDayStart(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (calendarDate.getUTCFullYear() !== year || calendarDate.getUTCMonth() !== month - 1 || calendarDate.getUTCDate() !== day) return undefined;
  return new Date(calendarDate.getTime() - SEOUL_OFFSET_MS);
}

export async function GET(request: Request) {
  const session = await readAdminSession((await cookies()).get(ADMIN_SESSION_COOKIE)?.value);
  if (!session || !await findActiveAdminById(session.adminId)) return NextResponse.json({ message: "관리자 인증이 필요합니다." }, { status: 401 });
  const event = await findActiveEvent();
  if (!event) return NextResponse.json({ message: "운영 중인 이벤트가 없습니다." }, { status: 404 });
  const url = new URL(request.url);
  const fromText = url.searchParams.get("from");
  const toText = url.searchParams.get("to");
  let range;
  if (fromText || toText) {
    const from = fromText ? seoulDayStart(fromText) : undefined;
    const to = toText ? seoulDayStart(toText) : undefined;
    if (!from || !to || from > to) return NextResponse.json({ message: "조회 기간을 올바르게 선택해 주세요." }, { status: 400 });
    range = { from, toExclusive: new Date(to.getTime() + DAY_MS) };
  }
  return NextResponse.json(await getDashboardStats(event.id, range), { headers: { "Cache-Control": "private, no-store" } });
}
