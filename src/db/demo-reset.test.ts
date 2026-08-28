import { describe, expect, it } from "vitest";

describe("demo reset guard", () => {
  it("refuses to reset production data", async () => {
    const { resetDemoData } = await import("./demo-reset");
    await expect(resetDemoData({ nodeEnv: "production" })).rejects.toThrow("Demo reset is disabled in production");
  });

  it("refuses any event slug outside the fixed proposal demo", async () => {
    const { resetDemoData } = await import("./demo-reset");
    await expect(resetDemoData({ nodeEnv: "development", eventSlug: "another-event" })).rejects.toThrow("Demo reset is restricted to the configured demo event");
  });
});
