import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("edge protection", () => {
  it("ships public assets in the production image", () => {
    const dockerfile = readFileSync("Dockerfile", "utf8");

    expect(dockerfile).toContain(
      "COPY --from=builder --chown=nextjs:nodejs /app/public ./public",
    );
  });

  it("installs a Korean system font for server-rendered result cards", () => {
    const dockerfile = readFileSync("Dockerfile", "utf8");

    expect(dockerfile).toContain("font-noto-cjk");
    expect(dockerfile).toContain("fontconfig");
  });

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

  it("uses container-network endpoints for PostgreSQL and MinIO", () => {
    const compose = readFileSync("compose.yaml", "utf8");
    expect(compose).toContain("DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/${DB_NAME}");
    expect(compose).toContain("S3_ENDPOINT: http://minio:9000");
    expect(compose).toContain("name: postgres_default");
    expect(compose).toContain("name: minio_default");
  });
});
