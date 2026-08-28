import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("edge protection", () => {
  it("rate limits store PIN login by Traefik's connection source", () => {
    const compose = readFileSync("compose.yaml", "utf8");
    expect(compose).toContain("traefik.http.routers.zodiac-store-login.rule");
    expect(compose).toContain("PathRegexp(`^/api/store/[^/]+/login$`)");
    expect(compose).toContain("traefik.http.middlewares.zodiac-store-login-limit.ratelimit.average: \"10\"");
    expect(compose).toContain("traefik.http.middlewares.zodiac-store-login-limit.ratelimit.period: 1m");
    expect(compose).toContain("traefik.http.middlewares.zodiac-store-login-limit.ratelimit.burst: \"5\"");
    expect(compose).toContain("traefik.http.routers.zodiac-admin-login.rule");
    expect(compose).toContain("Path(`/api/admin/login`)");
  });
});
