import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: () => ({ IDENTITY_HMAC_SECRET: "i".repeat(32), SESSION_SECRET: "s".repeat(32) }),
}));

import { createAnonymousIdentity, createAnonymousSession, readVisitorIdentity } from "./anonymous-session";

describe("anonymous visitor session", () => {
  it("round-trips a non-reversible anonymous identity", async () => {
    const identity = createAnonymousIdentity();

    expect(identity.provider).toBe("anonymous");
    expect(identity.identityKey).not.toMatch(/^[0-9a-f-]{36}$/i);
    await expect(readVisitorIdentity(undefined, await createAnonymousSession(identity))).resolves.toEqual(identity);
  });

  it("rejects a tampered anonymous session", async () => {
    const token = await createAnonymousSession(createAnonymousIdentity());

    await expect(readVisitorIdentity(undefined, `${token}tampered`)).resolves.toBeUndefined();
  });
});
