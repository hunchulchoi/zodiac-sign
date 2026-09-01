import { NextResponse } from "next/server";
import { ANONYMOUS_SESSION_COOKIE } from "@/features/identity/anonymous-session";
import { IDENTITY_SESSION_COOKIE, OAUTH_STATE_COOKIE } from "@/features/identity/demo-session";
import { hasValidOrigin } from "@/features/store/request";

export async function POST(request: Request) {
  if (process.env.MVP_TEST_MODE !== "true") {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ message: "요청을 확인할 수 없습니다." }, { status: 403 });
  }

  const response = NextResponse.json({ reset: true });
  response.cookies.delete(ANONYMOUS_SESSION_COOKIE);
  response.cookies.delete(IDENTITY_SESSION_COOKIE);
  response.cookies.delete(OAUTH_STATE_COOKIE);
  return response;
}
