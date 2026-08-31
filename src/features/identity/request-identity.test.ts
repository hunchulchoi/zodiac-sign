import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: () => ({ IDENTITY_HMAC_SECRET: "i".repeat(32), SESSION_SECRET: "s".repeat(32) }),
}));

import { createAnonymousIdentity, createAnonymousSession } from "./anonymous-session";
import { createIdentitySession } from "./demo-session";
import { identityFromCookieValues } from "./request-identity";

describe("identityFromCookieValues", () => {
  it("accepts a signed anonymous visitor when no legacy identity exists", async () => {
    const identity = createAnonymousIdentity();

    await expect(identityFromCookieValues(undefined, await createAnonymousSession(identity))).resolves.toEqual(identity);
  });

  it("prefers a valid legacy identity over an anonymous visitor", async () => {
    const legacyIdentity = { provider: "demo", identityKey: "legacy-owner" };
    const anonymousIdentity = createAnonymousIdentity();
    const legacyToken = await createIdentitySession(legacyIdentity);
    const anonymousToken = await createAnonymousSession(anonymousIdentity);

    await expect(identityFromCookieValues(legacyToken, anonymousToken)).resolves.toEqual(legacyIdentity);
  });
});
