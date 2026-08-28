import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { findActiveStoreBySlug } from "@/features/store/repository";
import {
  createStoreClientToken,
  createStoreSession,
  pinAttemptLimiter,
  readStoreClientToken,
  storeClientCookieOptions,
  storeCookieOptions,
  storePinAttemptLimiter,
  STORE_CLIENT_COOKIE,
  STORE_SESSION_COOKIE,
} from "@/features/store/session";
import { hasValidOrigin } from "@/features/store/request";

const input = z.object({ pin: z.string().regex(/^\d{4,8}$/) });

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "요청을 확인할 수 없습니다." }, { status: 403 });
  const { slug } = await params;
  const cookieStore = await cookies();
  const client = await readStoreClientToken(cookieStore.get(STORE_CLIENT_COOKIE)?.value, slug) ?? randomUUID();
  const withClientCookie = async (response: NextResponse) => {
    response.cookies.set(STORE_CLIENT_COOKIE, await createStoreClientToken(client, slug), storeClientCookieOptions);
    return response;
  };
  if (!pinAttemptLimiter.canAttempt(client, slug) || !storePinAttemptLimiter.canAttempt("store", slug)) {
    return withClientCookie(NextResponse.json({ message: "잠시 후 다시 시도해 주세요." }, { status: 429 }));
  }
  const store = await findActiveStoreBySlug(slug);
  const parsed = input.safeParse(await request.json().catch(() => undefined));
  const valid = Boolean(store && parsed.success && await bcrypt.compare(parsed.data.pin, store.pinHash));
  if (!valid || !store) {
    pinAttemptLimiter.recordFailure(client, slug);
    storePinAttemptLimiter.recordFailure("store", slug);
    return withClientCookie(NextResponse.json({ message: "매장 정보 또는 PIN을 확인해 주세요." }, { status: 401 }));
  }
  pinAttemptLimiter.clear(client, slug);
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(STORE_SESSION_COOKIE, await createStoreSession({ storeId: store.id, slug }), storeCookieOptions);
  return withClientCookie(response);
}
