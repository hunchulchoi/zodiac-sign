import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("rejects a missing database URL", () => {
    expect(() => parseEnv({ S3_BUCKET: "cards" })).toThrow("DATABASE_URL");
  });

  it("accepts MinIO path-style configuration", () => {
    const value = parseEnv({
      DATABASE_URL: "postgres://user:pass@localhost:5432/zodiac",
      S3_ENDPOINT: "http://localhost:9000",
      S3_PUBLIC_URL: "http://localhost:9000/cards",
      S3_BUCKET: "cards",
      S3_ACCESS_KEY_ID: "minio",
      S3_SECRET_ACCESS_KEY: "secret",
      S3_REGION: "ap-northeast-2",
      S3_FORCE_PATH_STYLE: "true",
      IDENTITY_HMAC_SECRET: "12345678901234567890123456789012",
      SESSION_SECRET: "12345678901234567890123456789012",
      NODE_ENV: "test"
    });

    expect(value.S3_FORCE_PATH_STYLE).toBe(true);
  });

  it("treats empty optional Kakao values as unset", () => {
    const value = parseEnv({
      DATABASE_URL: "postgres://user:pass@localhost:5432/zodiac",
      S3_ENDPOINT: "http://localhost:9000",
      S3_PUBLIC_URL: "http://localhost:9000/cards",
      S3_BUCKET: "cards",
      S3_ACCESS_KEY_ID: "minio",
      S3_SECRET_ACCESS_KEY: "secret",
      S3_REGION: "ap-northeast-2",
      S3_FORCE_PATH_STYLE: "true",
      IDENTITY_HMAC_SECRET: "12345678901234567890123456789012",
      SESSION_SECRET: "12345678901234567890123456789012",
      KAKAO_REST_API_KEY: "",
      KAKAO_CLIENT_SECRET: "",
      KAKAO_REDIRECT_URI: "",
      NODE_ENV: "test"
    });

    expect(value.KAKAO_REST_API_KEY).toBeUndefined();
    expect(value.KAKAO_CLIENT_SECRET).toBeUndefined();
    expect(value.KAKAO_REDIRECT_URI).toBeUndefined();
  });
});
