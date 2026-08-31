import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieGet, findActiveStoreBySlug, listRecentStoreRedemptions, readStoreSession } = vi.hoisted(() => ({
  cookieGet: vi.fn(),
  findActiveStoreBySlug: vi.fn(),
  listRecentStoreRedemptions: vi.fn(),
  readStoreSession: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookieGet }) }));
vi.mock("@/features/store/session", () => ({ STORE_SESSION_COOKIE: "store-session", readStoreSession }));
vi.mock("@/features/store/repository", () => ({ findActiveStoreBySlug }));
vi.mock("@/features/coupons/service", () => ({ listRecentStoreRedemptions, redeemCoupon: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  cookieGet.mockReturnValue({ value: "session" });
  readStoreSession.mockResolvedValue({ storeId: "store-id" });
  findActiveStoreBySlug.mockResolvedValue({ id: "store-id", slug: "starlight-cafe" });
  listRecentStoreRedemptions.mockResolvedValue([{ code: "STAR-ABCD2345", redeemedAt: new Date("2026-08-31T04:20:00.000Z") }]);
});

describe("GET /api/store/[slug]/redeem", () => {
  it("returns only the authenticated store's recent redemption history", async () => {
    const { GET } = await import("./route");
    const response = await GET(new Request("https://example.test/api/store/starlight-cafe/redeem"), { params: Promise.resolve({ slug: "starlight-cafe" }) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ history: [{ code: "STAR-ABCD2345", redeemedAt: "2026-08-31T04:20:00.000Z" }] });
    expect(listRecentStoreRedemptions).toHaveBeenCalledWith("store-id");
  });

  it("rejects history access without the matching store session", async () => {
    readStoreSession.mockResolvedValue(undefined);
    const { GET } = await import("./route");
    const response = await GET(new Request("https://example.test/api/store/starlight-cafe/redeem"), { params: Promise.resolve({ slug: "starlight-cafe" }) });

    expect(response.status).toBe(401);
    expect(listRecentStoreRedemptions).not.toHaveBeenCalled();
  });
});
