import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createIdentitySession,
  identityCookieOptions,
  IDENTITY_SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  readOAuthState,
} from "@/features/identity/demo-session";
import { identityKey } from "@/features/identity/hmac";
import { kakaoSubjectFromCode } from "@/features/identity/kakao";
import { env } from "@/lib/env";

function redirectToEvent(request: Request, parameter: string) {
  return NextResponse.redirect(new URL(`/event?${parameter}`, request.url));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const receivedState = url.searchParams.get("state");
  const cookieStore = await cookies();
  const storedState = await readOAuthState(cookieStore.get(OAUTH_STATE_COOKIE)?.value);

  if (!code || !receivedState || !storedState || receivedState !== storedState) {
    const response = redirectToEvent(request, "authError=%EC%9D%B8%EC%A6%9D%20%EC%9A%94%EC%B2%AD%EC%9D%84%20%ED%99%95%EC%9D%B8%ED%95%98%EC%A7%80%20%EB%AA%BB%ED%96%88%EC%8A%B5%EB%8B%88%EB%8B%A4.");
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  }

  try {
    const subject = await kakaoSubjectFromCode(code);
    const identity = {
      provider: "kakao",
      identityKey: identityKey("kakao", subject, env().IDENTITY_HMAC_SECRET),
    };
    const response = redirectToEvent(request, "authenticated=1");
    response.cookies.set(IDENTITY_SESSION_COOKIE, await createIdentitySession(identity), identityCookieOptions);
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "카카오 인증을 완료하지 못했습니다.";
    const response = redirectToEvent(request, `authError=${encodeURIComponent(message)}`);
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  }
}
