import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { IDENTITY_SESSION_COOKIE, readIdentitySession } from "@/features/identity/demo-session";
import { participationInputSchema } from "@/features/participation/input";
import { createOrRestoreParticipation } from "@/features/participation/service";

export async function POST(request: Request) {
  const identity = await readIdentitySession((await cookies()).get(IDENTITY_SESSION_COOKIE)?.value);
  if (!identity) return NextResponse.json({ message: "카드와 쿠폰을 보관하려면 먼저 인증해 주세요." }, { status: 401 });

  const parsed = participationInputSchema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "입력 내용을 확인해 주세요." }, { status: 400 });
  }

  try {
    const result = await createOrRestoreParticipation(parsed.data, identity);
    return NextResponse.json({ participationId: result.participation.id, created: result.created }, { status: result.created ? 201 : 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "참여를 저장하지 못했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
