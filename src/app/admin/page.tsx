import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findActiveAdminById, findActiveEvent } from "@/features/admin/repository";
import { ADMIN_SESSION_COOKIE, readAdminSession } from "@/features/admin/session";
import { getDashboardStats } from "@/features/reporting/service";
import { Dashboard } from "./dashboard";

function seoulInputDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export default async function AdminPage() {
  const session = await readAdminSession((await cookies()).get(ADMIN_SESSION_COOKIE)?.value);
  if (!session || !await findActiveAdminById(session.adminId)) redirect("/admin/login");
  const event = await findActiveEvent();
  if (!event) return <main className="admin-shell"><p>운영 중인 이벤트가 없습니다.</p></main>;
  return <main className="admin-shell"><Dashboard initialStats={await getDashboardStats(event.id)} initialRange={{ from: seoulInputDate(event.startsAt), to: seoulInputDate(event.endsAt) }} /></main>;
}
