import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createOAuthState, identityCookieOptions, OAUTH_STATE_COOKIE } from "@/features/identity/demo-session";
import { kakaoAuthorizeUrl } from "@/features/identity/kakao";

export async function GET(request: Request) {
  const state = randomUUID();
  try {
    const response = NextResponse.redirect(kakaoAuthorizeUrl(state));
    response.cookies.set(OAUTH_STATE_COOKIE, await createOAuthState(state), identityCookieOptions);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "카카오 인증을 시작하지 못했습니다.";
    return NextResponse.redirect(new URL(`/event?authError=${encodeURIComponent(message)}`, request.url));
  }
}
