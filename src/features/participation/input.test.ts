import { describe, expect, it } from "vitest";
import { participationInputSchema } from "./input";

describe("participationInputSchema", () => {
  it("rejects wishes longer than 40 characters", () => {
    expect(() => participationInputSchema.parse({
      sign: "aries",
      wish: "가".repeat(41),
      requiredConsent: true,
      optionalConsent: false,
    })).toThrow();
  });

  it("rejects unknown signs and missing required consent", () => {
    expect(() => participationInputSchema.parse({
      sign: "unknown",
      wish: "건강한 하루",
      requiredConsent: false,
      optionalConsent: false,
    })).toThrow();
  });
});
