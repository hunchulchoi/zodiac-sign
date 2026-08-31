import { afterEach, describe, expect, it, vi } from "vitest";

const { cookieGetMock, createOrRestoreParticipationMock } = vi.hoisted(() => ({
  cookieGetMock: vi.fn(),
  createOrRestoreParticipationMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: cookieGetMock }),
}));

vi.mock("@/features/participation/service", () => ({
  createOrRestoreParticipation: createOrRestoreParticipationMock,
}));

vi.mock("@/lib/env", () => ({
  env: () => ({ IDENTITY_HMAC_SECRET: "i".repeat(32), SESSION_SECRET: "s".repeat(32) }),
}));

import { createIdentitySession, IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { POST } from "./route";

const participationId = "11111111-1111-4111-8111-111111111111";

function participationRequest(requiredConsent = true) {
  return new Request("http://localhost/api/participations", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Zodiac-Device-Id": "11111111-1111-4111-8111-111111111111" },
    body: JSON.stringify({
      sign: "aries",
      wish: "건강한 하루",
      requiredConsent,
      optionalConsent: false,
    }),
  });
}

afterEach(() => {
  cookieGetMock.mockReset();
  createOrRestoreParticipationMock.mockReset();
});

describe("POST /api/participations", () => {
  it("creates an anonymous identity for a valid unauthenticated participation", async () => {
    cookieGetMock.mockReturnValue(undefined);
    createOrRestoreParticipationMock.mockResolvedValue({ participation: { id: participationId }, created: true });

    const response = await POST(participationRequest());

    expect(response.status).toBe(201);
    expect(response.headers.get("set-cookie")).toContain("zodiac_anonymous=");
    expect(createOrRestoreParticipationMock).toHaveBeenCalledWith(
      expect.objectContaining({ sign: "aries", wish: "건강한 하루" }),
      expect.objectContaining({ provider: "anonymous" }),
    );
  });

  it("does not mint a visitor cookie for invalid input", async () => {
    cookieGetMock.mockReturnValue(undefined);

    const response = await POST(participationRequest(false));

    expect(response.status).toBe(400);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(createOrRestoreParticipationMock).not.toHaveBeenCalled();
  });

  it("preserves a valid legacy identity without creating an anonymous cookie", async () => {
    const legacyIdentity = { provider: "demo", identityKey: "legacy-owner" };
    const legacyToken = await createIdentitySession(legacyIdentity);
    cookieGetMock.mockImplementation((name: string) => name === IDENTITY_SESSION_COOKIE ? { value: legacyToken } : undefined);
    createOrRestoreParticipationMock.mockResolvedValue({ participation: { id: participationId }, created: true });

    const response = await POST(participationRequest());

    expect(response.status).toBe(201);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(createOrRestoreParticipationMock).toHaveBeenCalledWith(expect.any(Object), legacyIdentity);
  });

  it("maps concurrent first requests from one browser to the same identity", async () => {
    cookieGetMock.mockReturnValue(undefined);
    createOrRestoreParticipationMock.mockResolvedValue({ participation: { id: participationId }, created: true });

    await POST(participationRequest());
    await POST(participationRequest());

    const firstIdentity = createOrRestoreParticipationMock.mock.calls[0][1];
    const secondIdentity = createOrRestoreParticipationMock.mock.calls[1][1];
    expect(firstIdentity).toEqual(secondIdentity);
  });

  it("rejects an anonymous request without a valid browser device id", async () => {
    cookieGetMock.mockReturnValue(undefined);
    const request = participationRequest();
    request.headers.delete("X-Zodiac-Device-Id");

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(createOrRestoreParticipationMock).not.toHaveBeenCalled();
  });
});
