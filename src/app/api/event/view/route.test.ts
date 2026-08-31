import { beforeEach, describe, expect, it, vi } from "vitest";

const { findCurrentEvent, recordEventPageView } = vi.hoisted(() => ({
  findCurrentEvent: vi.fn(),
  recordEventPageView: vi.fn(),
}));

vi.mock("@/features/events/repository", () => ({ findCurrentEvent }));
vi.mock("@/features/visits/repository", () => ({ recordEventPageView }));

beforeEach(() => {
  vi.resetAllMocks();
  findCurrentEvent.mockResolvedValue({ id: "11111111-1111-4111-8111-111111111111" });
  recordEventPageView.mockResolvedValue(undefined);
});

function request(body: unknown) {
  return new Request("https://example.test/api/event/view", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/event/view", () => {
  it("records a valid anonymous event page opening", async () => {
    const { POST } = await import("./route");
    const response = await POST(request({ sign: "leo", spot: "garden-a" }));

    expect(response.status).toBe(204);
    expect(recordEventPageView).toHaveBeenCalledWith({
      eventId: "11111111-1111-4111-8111-111111111111",
      sign: "leo",
      spot: "garden-a",
    });
  });

  it("rejects an invalid zodiac sign", async () => {
    const { POST } = await import("./route");
    const response = await POST(request({ sign: "not-a-sign" }));

    expect(response.status).toBe(400);
    expect(recordEventPageView).not.toHaveBeenCalled();
  });

  it("does not interrupt the visitor when persistence fails", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    recordEventPageView.mockRejectedValue(new Error("database unavailable"));
    const { POST } = await import("./route");
    const response = await POST(request({ sign: "leo" }));

    expect(response.status).toBe(204);
    expect(errorLog).toHaveBeenCalledOnce();
  });
});
