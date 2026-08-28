import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { IDENTITY_SESSION_COOKIE, readIdentitySession } from "@/features/identity/demo-session";

type ImageRouteProps = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: ImageRouteProps) {
  const identity = await readIdentitySession((await cookies()).get(IDENTITY_SESSION_COOKIE)?.value);
  if (!identity) return new NextResponse(null, { status: 401 });
  try {
    const { getOwnedResultCardImage } = await import("@/features/cards/service");
    const image = await getOwnedResultCardImage((await params).id, identity.identityKey);
    return new NextResponse(image as unknown as BodyInit, { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", "Content-Disposition": "inline; filename=\"zodiac-wish-card.png\"" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
