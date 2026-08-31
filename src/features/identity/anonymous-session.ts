import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { createIdentitySession, identityCookieOptions, readIdentitySession, type Identity } from "./demo-session";
import { identityKey } from "./hmac";

export const ANONYMOUS_SESSION_COOKIE = "zodiac_anonymous";
export const anonymousCookieOptions = { ...identityCookieOptions, maxAge: 60 * 60 * 24 * 60 };

export function createAnonymousIdentity(source: string = randomUUID()): Identity {
  return {
    provider: "anonymous",
    identityKey: identityKey("anonymous", source, env().IDENTITY_HMAC_SECRET),
  };
}

export function createAnonymousSession(identity: Identity) {
  return createIdentitySession(identity, "60d");
}

export async function readVisitorIdentity(legacy?: string, anonymous?: string): Promise<Identity | undefined> {
  return (await readIdentitySession(legacy)) ?? (await readIdentitySession(anonymous));
}
