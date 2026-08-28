import { describe, expect, it } from "vitest";
import { hasValidOrigin, requestClientKey } from "./request";

describe("store request protection", () => {
  it("accepts only a same-host browser origin", () => {
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "https://zodiac.devfor.link" } }))).toBe(true);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "https://evil.example" } }))).toBe(false);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem"))).toBe(false);
  });

  it("uses the first trusted proxy client address", () => {
    const request = new Request("https://zodiac.devfor.link", { headers: { "x-forwarded-for": "203.0.113.8, 10.0.0.2" } });
    expect(requestClientKey(request)).toBe("203.0.113.8");
  });
});
