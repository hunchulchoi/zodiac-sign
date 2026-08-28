import { NextResponse } from "next/server";
type CardRouteProps = { params: Promise<{ id: string }> };

export async function POST(_: Request, { params }: CardRouteProps) {
  try {
    const { ensureResultCard } = await import("@/features/cards/service");
    const card = await ensureResultCard((await params).id);
    return NextResponse.json({ status: card.status, publicUrl: card.publicUrl, errorMessage: card.errorMessage }, { status: card.status === "FAILED" ? 502 : 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "카드를 생성하지 못했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
