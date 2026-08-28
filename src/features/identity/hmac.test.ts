import { describe, expect, it } from "vitest";
import { identityKey } from "./hmac";

describe("identityKey", () => {
  it("creates stable non-reversible identity keys", () => {
    expect(identityKey("kakao", "123", "x".repeat(32))).toBe(
      identityKey("kakao", "123", "x".repeat(32)),
    );
    expect(identityKey("kakao", "123", "x".repeat(32))).not.toContain("123");
  });
});
