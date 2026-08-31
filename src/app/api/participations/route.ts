import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ANONYMOUS_SESSION_COOKIE,
  anonymousCookieOptions,
  createAnonymousIdentity,
  createAnonymousSession,
  readVisitorIdentity,
} from "@/features/identity/anonymous-session";
import { IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { participationInputSchema } from "@/features/participation/input";
import { createOrRestoreParticipation } from "@/features/participation/service";

export async function POST(request: Request) {
  const parsed = participationInputSchema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "입력 내용을 확인해 주세요." }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    const existingIdentity = await readVisitorIdentity(
      cookieStore.get(IDENTITY_SESSION_COOKIE)?.value,
      cookieStore.get(ANONYMOUS_SESSION_COOKIE)?.value,
    );
    const deviceId = request.headers.get("X-Zodiac-Device-Id");
    if (!existingIdentity && (!deviceId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(deviceId))) {
      return NextResponse.json({ message: "브라우저 식별 정보를 확인해 주세요." }, { status: 400 });
    }
    const identity = existingIdentity ?? createAnonymousIdentity(deviceId!);
    const result = await createOrRestoreParticipation(parsed.data, identity);
    const response = NextResponse.json({ participationId: result.participation.id, created: result.created }, { status: result.created ? 201 : 200 });
    if (!existingIdentity) {
      response.cookies.set(ANONYMOUS_SESSION_COOKIE, await createAnonymousSession(identity), anonymousCookieOptions);
    }
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "참여를 저장하지 못했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
