import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: () => ({ SESSION_SECRET: "s".repeat(32) }) }));

describe("store sessions", () => {
  it("scopes the cookie to both store pages and store APIs", async () => {
    const { storeCookieOptions } = await import("./session");
    expect(storeCookieOptions.path).toBe("/");
  });

  it("binds a signed session to one store", async () => {
    const { createStoreSession, readStoreSession } = await import("./session");
    const token = await createStoreSession({ storeId: "11111111-1111-4111-8111-111111111111", slug: "seoul-garden" });

    await expect(readStoreSession(token, "seoul-garden")).resolves.toMatchObject({ slug: "seoul-garden" });
    await expect(readStoreSession(token, "busan-harbor")).resolves.toBeUndefined();
  });

  it("binds an anonymous client token to one store without trusting request headers", async () => {
    const { createStoreClientToken, readStoreClientToken } = await import("./session");
    const token = await createStoreClientToken("client-123", "seoul-garden");
    await expect(readStoreClientToken(token, "seoul-garden")).resolves.toBe("client-123");
    await expect(readStoreClientToken(token, "busan-harbor")).resolves.toBeUndefined();
  });

  it("locks repeated PIN failures by client and store", async () => {
    const { PinAttemptLimiter } = await import("./session");
    const limiter = new PinAttemptLimiter({ maxFailures: 3, windowMs: 60_000, lockMs: 120_000 });
    const now = new Date("2026-08-28T00:00:00.000Z");

    expect(limiter.canAttempt("client-a", "seoul", now)).toBe(true);
    limiter.recordFailure("client-a", "seoul", now);
    limiter.recordFailure("client-a", "seoul", now);
    limiter.recordFailure("client-a", "seoul", now);
    expect(limiter.canAttempt("client-a", "seoul", now)).toBe(false);
    expect(limiter.canAttempt("client-b", "seoul", now)).toBe(true);
    expect(limiter.canAttempt("client-a", "seoul", new Date(now.getTime() + 120_001))).toBe(true);
  });

  it("evicts expired or oldest buckets instead of growing without bound", async () => {
    const { PinAttemptLimiter } = await import("./session");
    const limiter = new PinAttemptLimiter({ maxFailures: 1, windowMs: 60_000, lockMs: 120_000, maxEntries: 2 });
    const now = new Date("2026-08-28T00:00:00.000Z");
    limiter.recordFailure("client-a", "seoul", now);
    limiter.recordFailure("client-b", "seoul", now);
    limiter.recordFailure("client-c", "seoul", now);
    expect(limiter.canAttempt("client-a", "seoul", now)).toBe(true);
    expect(limiter.canAttempt("client-c", "seoul", now)).toBe(false);
  });
});
