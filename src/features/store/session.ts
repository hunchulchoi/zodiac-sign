import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

export const STORE_SESSION_COOKIE = "zodiac_store_session";
export const STORE_CLIENT_COOKIE = "zodiac_store_client";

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

export async function createStoreClientToken(clientId: string, slug: string): Promise<string> {
  return new SignJWT({ clientId, slug, purpose: "store-client" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

export async function readStoreClientToken(value: string | undefined, expectedSlug: string): Promise<string | undefined> {
  if (!value) return undefined;
  try {
    const { payload } = await jwtVerify(value, secret(), { algorithms: ["HS256"] });
    if (payload.purpose !== "store-client" || payload.slug !== expectedSlug || typeof payload.clientId !== "string") return undefined;
    return payload.clientId;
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

export const storeClientCookieOptions = {
  ...storeCookieOptions,
  maxAge: 60 * 60 * 24 * 30,
};

type Attempt = { failures: number[]; lockedUntil?: number };

export class PinAttemptLimiter {
  private attempts = new Map<string, Attempt>();
  constructor(private options: { maxFailures: number; windowMs: number; lockMs: number; maxEntries?: number }) {}

  private key(client: string, store: string) { return `${store}:${client}`; }

  private prune(now: number): void {
    const cutoff = now - this.options.windowMs;
    for (const [key, attempt] of this.attempts) {
      attempt.failures = attempt.failures.filter((time) => time > cutoff);
      if ((!attempt.lockedUntil || attempt.lockedUntil <= now) && attempt.failures.length === 0) this.attempts.delete(key);
    }
  }

  private makeRoom(): void {
    const maxEntries = this.options.maxEntries ?? 5_000;
    while (this.attempts.size >= maxEntries) {
      const oldest = this.attempts.keys().next().value;
      if (oldest === undefined) break;
      this.attempts.delete(oldest);
    }
  }

  canAttempt(client: string, store: string, now = new Date()): boolean {
    this.prune(now.getTime());
    const key = this.key(client, store);
    const attempt = this.attempts.get(key);
    if (!attempt) return true;
    if (attempt.lockedUntil && attempt.lockedUntil > now.getTime()) return false;
    if (attempt.lockedUntil) this.attempts.delete(key);
    return true;
  }

  recordFailure(client: string, store: string, now = new Date()): void {
    this.prune(now.getTime());
    const key = this.key(client, store);
    const cutoff = now.getTime() - this.options.windowMs;
    const existing = this.attempts.get(key);
    if (!existing) this.makeRoom();
    const attempt = existing ?? { failures: [] };
    attempt.failures = attempt.failures.filter((time) => time > cutoff);
    attempt.failures.push(now.getTime());
    if (attempt.failures.length >= this.options.maxFailures) attempt.lockedUntil = now.getTime() + this.options.lockMs;
    this.attempts.set(key, attempt);
  }

  clear(client: string, store: string): void { this.attempts.delete(this.key(client, store)); }
}

export const pinAttemptLimiter = new PinAttemptLimiter({ maxFailures: 5, windowMs: 10 * 60_000, lockMs: 15 * 60_000, maxEntries: 5_000 });
export const storePinAttemptLimiter = new PinAttemptLimiter({ maxFailures: 20, windowMs: 10 * 60_000, lockMs: 15 * 60_000, maxEntries: 100 });
