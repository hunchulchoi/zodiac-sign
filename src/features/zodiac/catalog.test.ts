import { describe, expect, it } from "vitest";
import { isZodiacSign, ZODIAC_SIGNS } from "./catalog";

describe("zodiac catalog", () => {
  it("contains exactly twelve unique signs", () => {
    expect(new Set(ZODIAC_SIGNS.map((item) => item.slug)).size).toBe(12);
  });

  it("rejects unknown QR values", () => {
    expect(isZodiacSign("unknown")).toBe(false);
  });
});
