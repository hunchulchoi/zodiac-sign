import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ANONYMOUS_SESSION_COOKIE } from "@/features/identity/anonymous-session";
import { IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { identityFromCookieValues } from "@/features/identity/request-identity";
type CardRouteProps = { params: Promise<{ id: string }> };

async function identityForCard() {
  const cookieStore = await cookies();
  return identityFromCookieValues(
    cookieStore.get(IDENTITY_SESSION_COOKIE)?.value,
    cookieStore.get(ANONYMOUS_SESSION_COOKIE)?.value,
  );
}

export async function POST(_: Request, { params }: CardRouteProps) {
  const identity = await identityForCard();
  if (!identity) return NextResponse.json({ message: "카드를 확인하려면 인증해 주세요." }, { status: 401 });
  try {
    const { ensureResultCard } = await import("@/features/cards/service");
    const card = await ensureResultCard((await params).id, identity.identityKey);
    return NextResponse.json({ status: card.status }, { status: card.status === "FAILED" ? 502 : 200 });
  } catch {
    return NextResponse.json({ message: "카드를 생성하지 못했습니다." }, { status: 500 });
  }
}
