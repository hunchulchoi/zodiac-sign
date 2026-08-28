import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

export const STORE_SESSION_COOKIE = "zodiac_store_session";

export type StoreSession = { storeId: string; slug: string };

function secret() {
  return new TextEncoder().encode(env().SESSION_SECRET);
}

export async function createStoreSession(store: StoreSession): Promise<string> {
  return new SignJWT({ storeId: store.storeId, slug: store.slug, purpose: "store" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());
}

export async function readStoreSession(value: string | undefined, expectedSlug: string): Promise<StoreSession | undefined> {
  if (!value) return undefined;
  try {
    const { payload } = await jwtVerify(value, secret(), { algorithms: ["HS256"] });
    if (payload.purpose !== "store" || payload.slug !== expectedSlug || typeof payload.storeId !== "string") return undefined;
    return { storeId: payload.storeId, slug: expectedSlug };
  } catch {
    return undefined;
  }
}

export const storeCookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 8,
};

type Attempt = { failures: number[]; lockedUntil?: number };

export class PinAttemptLimiter {
  private attempts = new Map<string, Attempt>();
  constructor(private options: { maxFailures: number; windowMs: number; lockMs: number }) {}

  private key(client: string, store: string) { return `${store}:${client}`; }

  canAttempt(client: string, store: string, now = new Date()): boolean {
    const key = this.key(client, store);
    const attempt = this.attempts.get(key);
    if (!attempt) return true;
    if (attempt.lockedUntil && attempt.lockedUntil > now.getTime()) return false;
    if (attempt.lockedUntil) this.attempts.delete(key);
    return true;
  }

  recordFailure(client: string, store: string, now = new Date()): void {
    const key = this.key(client, store);
    const cutoff = now.getTime() - this.options.windowMs;
    const attempt = this.attempts.get(key) ?? { failures: [] };
    attempt.failures = attempt.failures.filter((time) => time > cutoff);
    attempt.failures.push(now.getTime());
    if (attempt.failures.length >= this.options.maxFailures) attempt.lockedUntil = now.getTime() + this.options.lockMs;
    this.attempts.set(key, attempt);
  }

  clear(client: string, store: string): void { this.attempts.delete(this.key(client, store)); }
}

export const pinAttemptLimiter = new PinAttemptLimiter({ maxFailures: 5, windowMs: 10 * 60_000, lockMs: 15 * 60_000 });
