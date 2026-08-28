import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { findActiveAdminById, findActiveEvent } from "@/features/admin/repository";
import { ADMIN_SESSION_COOKIE, readAdminSession } from "@/features/admin/session";
import { getDashboardStats } from "@/features/reporting/service";

export async function GET() {
  const session = await readAdminSession((await cookies()).get(ADMIN_SESSION_COOKIE)?.value);
  if (!session || !await findActiveAdminById(session.adminId)) return NextResponse.json({ message: "관리자 인증이 필요합니다." }, { status: 401 });
  const event = await findActiveEvent();
  if (!event) return NextResponse.json({ message: "운영 중인 이벤트가 없습니다." }, { status: 404 });
  return NextResponse.json(await getDashboardStats(event.id), { headers: { "Cache-Control": "private, no-store" } });
}
