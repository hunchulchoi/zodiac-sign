import { NextResponse } from "next/server";
import { z } from "zod";
import { createIdentitySession, identityCookieOptions, IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { identityKey } from "@/features/identity/hmac";
import { env } from "@/lib/env";

const demoPersonas = z.enum(["starlight", "comet", "moon"]);
const demoSubjects: Record<z.infer<typeof demoPersonas>, string> = {
  starlight: "demo-starlight",
  comet: "demo-comet",
  moon: "demo-moon",
};

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ message: "시연용 인증은 현재 사용할 수 없습니다." }, { status: 404 });
  }

  const body = await request.json().catch(() => undefined);
  const parsed = demoPersonas.safeParse(body?.persona);
  if (!parsed.success) {
    return NextResponse.json({ message: "시연용 계정을 선택해 주세요." }, { status: 400 });
  }

  const identity = {
    provider: "demo",
    identityKey: identityKey(
      "demo",
      process.env.E2E_TEST_MODE === "true" && typeof body?.subject === "string" && /^[0-9a-f-]{36}$/i.test(body.subject)
        ? `e2e-${body.subject}`
        : demoSubjects[parsed.data],
      env().IDENTITY_HMAC_SECRET,
    ),
  };
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(IDENTITY_SESSION_COOKIE, await createIdentitySession(identity), identityCookieOptions);
  return response;
}
