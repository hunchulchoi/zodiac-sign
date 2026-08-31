import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: () => ({ SESSION_SECRET: "s".repeat(32) }) }));

describe("admin session", () => {
  it("signs a short-lived purpose-bound admin identity", async () => {
    const { createAdminSession, readAdminSession, adminCookieOptions } = await import("./session");
    const token = await createAdminSession({ adminId: "11111111-1111-4111-8111-111111111111", email: "admin@example.com" });
    await expect(readAdminSession(token)).resolves.toEqual({ adminId: "11111111-1111-4111-8111-111111111111", email: "admin@example.com" });
    expect(adminCookieOptions).toMatchObject({ httpOnly: true, sameSite: "strict", path: "/", maxAge: 7200 });
  });

  it("rejects malformed tokens", async () => {
    const { readAdminSession } = await import("./session");
    await expect(readAdminSession("not-a-token")).resolves.toBeUndefined();
  });
});
