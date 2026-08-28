import { afterEach, describe, expect, it, vi } from "vitest";
import { hasValidOrigin } from "./request";

afterEach(() => vi.unstubAllEnvs());

describe("store request protection", () => {
  it("accepts only a same-host browser origin", () => {
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "https://zodiac.devfor.link" } }))).toBe(true);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "https://evil.example" } }))).toBe(false);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem", { headers: { origin: "http://zodiac.devfor.link" } }))).toBe(false);
    expect(hasValidOrigin(new Request("https://zodiac.devfor.link/api/store/demo/redeem"))).toBe(false);
  });

  it("uses the configured public origin behind TLS termination", () => {
    vi.stubEnv("APP_ORIGIN", "https://zodiac.devfor.link");
    const proxied = new Request("http://zodiac.devfor.link/api/admin/login", { headers: { origin: "https://zodiac.devfor.link" } });
    expect(hasValidOrigin(proxied)).toBe(true);
  });
});
