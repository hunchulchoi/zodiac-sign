import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { listRecentStoreRedemptions, redeemCoupon } from "@/features/coupons/service";
import { findActiveStoreBySlug } from "@/features/store/repository";
import { hasValidOrigin } from "@/features/store/request";
import { readStoreSession, STORE_SESSION_COOKIE } from "@/features/store/session";

const input = z.object({ code: z.string().min(1).max(32) });

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await readStoreSession((await cookies()).get(STORE_SESSION_COOKIE)?.value, slug);
  if (!session) return NextResponse.json({ message: "매장 인증이 필요합니다." }, { status: 401 });
  const store = await findActiveStoreBySlug(slug);
  if (!store || store.id !== session.storeId) return NextResponse.json({ message: "매장 인증이 필요합니다." }, { status: 401 });
  return NextResponse.json({ history: await listRecentStoreRedemptions(session.storeId) });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "요청을 확인할 수 없습니다." }, { status: 403 });
  const { slug } = await params;
  const session = await readStoreSession((await cookies()).get(STORE_SESSION_COOKIE)?.value, slug);
  if (!session) return NextResponse.json({ message: "매장 인증이 필요합니다." }, { status: 401 });
  const store = await findActiveStoreBySlug(slug);
  if (!store || store.id !== session.storeId) return NextResponse.json({ message: "매장 인증이 필요합니다." }, { status: 401 });
  const parsed = input.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return NextResponse.json({ message: "쿠폰 번호를 확인해 주세요." }, { status: 400 });
  try {
    const result = await redeemCoupon(session.storeId, parsed.data.code);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ message: "쿠폰을 처리하지 못했습니다." }, { status: 500 });
  }
}
