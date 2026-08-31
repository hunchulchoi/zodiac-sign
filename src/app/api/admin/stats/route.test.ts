import { beforeEach, describe, expect, it, vi } from "vitest";

const { getDashboardStats, readAdminSession } = vi.hoisted(() => ({
  getDashboardStats: vi.fn(),
  readAdminSession: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "session" }) }) }));
vi.mock("@/features/admin/session", () => ({ ADMIN_SESSION_COOKIE: "admin", readAdminSession }));
vi.mock("@/features/admin/repository", () => ({
  findActiveAdminById: async () => ({ id: "admin-id" }),
  findActiveEvent: async () => ({ id: "event-id" }),
}));
vi.mock("@/features/reporting/service", () => ({ getDashboardStats }));

beforeEach(() => {
  vi.resetAllMocks();
  readAdminSession.mockResolvedValue({ adminId: "admin-id" });
  getDashboardStats.mockResolvedValue({ totals: {} });
});

describe("admin stats date range", () => {
  it("converts inclusive Seoul dates to an exclusive UTC query range", async () => {
    const { GET } = await import("./route");
    const response = await GET(new Request("https://example.test/api/admin/stats?from=2026-11-12&to=2026-11-13"));

    expect(response.status).toBe(200);
    expect(getDashboardStats).toHaveBeenCalledWith("event-id", {
      from: new Date("2026-11-11T15:00:00.000Z"),
      toExclusive: new Date("2026-11-13T15:00:00.000Z"),
    });
  });

  it("rejects a reversed date range without querying the report", async () => {
    const { GET } = await import("./route");
    const response = await GET(new Request("https://example.test/api/admin/stats?from=2026-11-14&to=2026-11-13"));

    expect(response.status).toBe(400);
    expect(getDashboardStats).not.toHaveBeenCalled();
  });
});
