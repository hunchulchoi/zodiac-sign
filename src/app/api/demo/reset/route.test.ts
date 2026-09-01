import { afterEach, describe, expect, it } from "vitest";
import { POST } from "./route";

const previousMode = process.env.MVP_TEST_MODE;
const previousOrigin = process.env.APP_ORIGIN;

afterEach(() => {
  process.env.MVP_TEST_MODE = previousMode;
  process.env.APP_ORIGIN = previousOrigin;
});

describe("POST /api/demo/reset", () => {
  it("is unavailable outside MVP test mode", async () => {
    process.env.MVP_TEST_MODE = "false";
    const response = await POST(new Request("https://zodiac.devfor.link/api/demo/reset", { method: "POST", headers: { origin: "https://zodiac.devfor.link" } }));
    expect(response.status).toBe(404);
  });

  it("expires only browser identity cookies in MVP test mode", async () => {
    process.env.MVP_TEST_MODE = "true";
    process.env.APP_ORIGIN = "https://zodiac.devfor.link";
    const response = await POST(new Request("https://zodiac.devfor.link/api/demo/reset", { method: "POST", headers: { origin: "https://zodiac.devfor.link" } }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reset: true });
    const cookies = response.headers.getSetCookie().join("\n");
    expect(cookies).toContain("zodiac_anonymous=");
    expect(cookies).toContain("zodiac_identity=");
    expect(cookies).toContain("zodiac_oauth_state=");
    expect(cookies).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });
});
