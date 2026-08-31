import { jwtVerify, SignJWT } from "jose";
import { env } from "@/lib/env";

export const IDENTITY_SESSION_COOKIE = "zodiac_identity";
export const OAUTH_STATE_COOKIE = "zodiac_oauth_state";

export type Identity = {
  identityKey: string;
  provider: string;
};

function signingSecret() {
  return new TextEncoder().encode(env().SESSION_SECRET);
}

async function sign(payload: Record<string, string>, expiration = "2h") {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiration)
    .sign(signingSecret());
}

async function verify(value: string) {
  const { payload } = await jwtVerify(value, signingSecret(), { algorithms: ["HS256"] });
  return payload;
}

export function createIdentitySession(identity: Identity, expiration = "2h") {
  return sign({ identityKey: identity.identityKey, provider: identity.provider }, expiration);
}

export async function readIdentitySession(value: string | undefined): Promise<Identity | undefined> {
  if (!value) return undefined;

  try {
    const payload = await verify(value);
    if (typeof payload.identityKey !== "string" || typeof payload.provider !== "string") return undefined;
    return { identityKey: payload.identityKey, provider: payload.provider };
  } catch {
    return undefined;
  }
}

/** Authentication UI must reflect a verified identity session, never a query flag. */
export async function hasIdentitySession(value: string | undefined): Promise<boolean> {
  return Boolean(await readIdentitySession(value));
}

export function createOAuthState(state: string) {
  return sign({ state });
}

export async function readOAuthState(value: string | undefined): Promise<string | undefined> {
  if (!value) return undefined;

  try {
    const payload = await verify(value);
    return typeof payload.state === "string" ? payload.state : undefined;
  } catch {
    return undefined;
  }
}

export const identityCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 2,
};
