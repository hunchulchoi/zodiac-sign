import { describe, expect, it } from "vitest";
import { hasValidOrigin } from "./request";

describe("store request protection", () => {
  it("accepts only a same-host browser origin", () => {
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "https://zodiac.devfor.link" } }))).toBe(true);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "https://evil.example" } }))).toBe(false);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "http://zodiac.devfor.link" } }))).toBe(false);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem"))).toBe(false);
  });
});
