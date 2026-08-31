import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { findActiveAdminByEmail } from "@/features/admin/repository";
import { ADMIN_SESSION_COOKIE, adminCookieOptions, createAdminSession } from "@/features/admin/session";
import { hasValidOrigin } from "@/features/store/request";

const input = z.object({ email: z.string().email().max(320).transform((value) => value.toLowerCase()), password: z.string().min(8).max(128) });
const DUMMY_PASSWORD_HASH = "$2b$12$A01eaKCbv.LZlse0d4vYW.Iq3WdWMPtw8nVUTqQXOtS/t6qNP/xbG";

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "요청을 확인할 수 없습니다." }, { status: 403 });
  const parsed = input.safeParse(await request.json().catch(() => undefined));
  const admin = parsed.success ? await findActiveAdminByEmail(parsed.data.email) : undefined;
  const passwordMatches = await bcrypt.compare(parsed.success ? parsed.data.password : "", admin?.passwordHash ?? DUMMY_PASSWORD_HASH);
  const valid = Boolean(admin && parsed.success && passwordMatches);
  if (!valid || !admin) return NextResponse.json({ message: "이메일 또는 비밀번호를 확인해 주세요." }, { status: 401 });

  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, await createAdminSession({ adminId: admin.id, email: admin.email }), adminCookieOptions);
  return response;
}
