import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: () => ({ SESSION_SECRET: "x".repeat(32) }),
}));

import { createIdentitySession, createOAuthState, hasIdentitySession } from "./demo-session";

describe("hasIdentitySession", () => {
  it("derives authentication only from a verified signed identity session", async () => {
    const identitySession = await createIdentitySession({ identityKey: "hashed-identity", provider: "demo" });
    const oauthStateSession = await createOAuthState("oauth-state");

    await expect(hasIdentitySession(identitySession)).resolves.toBe(true);
    await expect(hasIdentitySession(oauthStateSession)).resolves.toBe(false);
    await expect(hasIdentitySession("authenticated=1")).resolves.toBe(false);
  });
});
