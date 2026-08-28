import { env } from "@/lib/env";
import type { Env } from "@/lib/env";

const KAKAO_AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";
const KAKAO_TOKEN_URL = "https://kauth.kakao.com/oauth/token";
const KAKAO_USER_URL = "https://kapi.kakao.com/v2/user/me";

type KakaoConfig = Env & {
  KAKAO_REST_API_KEY: string;
  KAKAO_REDIRECT_URI: string;
};

function kakaoConfig(): KakaoConfig {
  const configuration = env();
  if (!configuration.KAKAO_REST_API_KEY || !configuration.KAKAO_REDIRECT_URI) {
    throw new Error("카카오 인증 설정이 아직 준비되지 않았습니다.");
  }
  return configuration as KakaoConfig;
}

export function kakaoAuthorizeUrl(state: string) {
  const configuration = kakaoConfig();
  const query = new URLSearchParams({
    client_id: configuration.KAKAO_REST_API_KEY,
    redirect_uri: configuration.KAKAO_REDIRECT_URI,
    response_type: "code",
    state,
  });
  return `${KAKAO_AUTHORIZE_URL}?${query}`;
}

export async function kakaoSubjectFromCode(code: string): Promise<string> {
  const configuration = kakaoConfig();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: configuration.KAKAO_REST_API_KEY,
    redirect_uri: configuration.KAKAO_REDIRECT_URI,
    code,
  });
  if (configuration.KAKAO_CLIENT_SECRET) body.set("client_secret", configuration.KAKAO_CLIENT_SECRET);

  const tokenResponse = await fetch(KAKAO_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
    cache: "no-store",
  });
  if (!tokenResponse.ok) throw new Error("카카오 인증을 완료하지 못했습니다.");

  const token = await tokenResponse.json() as { access_token?: unknown };
  if (typeof token.access_token !== "string") throw new Error("카카오 인증 응답이 올바르지 않습니다.");

  const profileResponse = await fetch(KAKAO_USER_URL, {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  if (!profileResponse.ok) throw new Error("카카오 계정 정보를 확인하지 못했습니다.");

  const profile = await profileResponse.json() as { id?: unknown };
  if (typeof profile.id !== "number" && typeof profile.id !== "string") {
    throw new Error("카카오 계정 식별자를 확인하지 못했습니다.");
  }
  return String(profile.id);
}
