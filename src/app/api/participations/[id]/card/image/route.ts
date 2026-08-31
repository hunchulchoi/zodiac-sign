import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ANONYMOUS_SESSION_COOKIE } from "@/features/identity/anonymous-session";
import { IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { identityFromCookieValues } from "@/features/identity/request-identity";

type ImageRouteProps = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: ImageRouteProps) {
  const cookieStore = await cookies();
  const identity = await identityFromCookieValues(
    cookieStore.get(IDENTITY_SESSION_COOKIE)?.value,
    cookieStore.get(ANONYMOUS_SESSION_COOKIE)?.value,
  );
  if (!identity) return new NextResponse(null, { status: 401 });
  try {
    const { getOwnedResultCardImage } = await import("@/features/cards/service");
    const image = await getOwnedResultCardImage((await params).id, identity.identityKey);
    return new NextResponse(image as unknown as BodyInit, { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", "Content-Disposition": "inline; filename=\"zodiac-wish-card.png\"" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
