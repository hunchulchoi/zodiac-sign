import { describe, expect, it } from "vitest";
import { formatCouponCodeInput, generateCouponCode, normalizeCouponCode } from "./code";

describe("coupon codes", () => {
  it("generates readable uppercase codes without ambiguous characters", () => {
    for (let index = 0; index < 100; index += 1) {
      expect(generateCouponCode()).toMatch(/^STAR-[A-HJ-NP-Z2-9]{8}$/);
    }
  });

  it("normalizes spaces and lowercase without accepting punctuation", () => {
    expect(normalizeCouponCode(" star-abcd 2345 ")).toBe("STAR-ABCD2345");
    expect(normalizeCouponCode("STAR-ABCD-EFGH")).toBe("STAR-ABCDEFGH");
    expect(normalizeCouponCode("STAR-ABCD-2345!")).toBeUndefined();
  });

  it("masks staff input as STAR-XXXX-XXXX while typing", () => {
    expect(formatCouponCodeInput("")).toBe("STAR-");
    expect(formatCouponCodeInput("a")).toBe("STAR-A");
    expect(formatCouponCodeInput("star-abcd2345")).toBe("STAR-ABCD-2345");
    expect(formatCouponCodeInput("ABCD-2345-extra")).toBe("STAR-ABCD-2345");
  });
});
