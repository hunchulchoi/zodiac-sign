import { describe, expect, it } from "vitest";
import { wrapKorean } from "./wrap-korean";

describe("wrapKorean", () => {
  it("wraps Korean text without losing characters", () => {
    expect(wrapKorean("새로운 도전을 시작하고 싶어요", 8, 3)).toEqual([
      "새로운 도전을",
      "시작하고",
      "싶어요",
    ]);
  });

  it("adds an ellipsis when lines overflow", () => {
    expect(wrapKorean("가".repeat(20), 5, 2)).toEqual(["가가가가가", "가가가가…"]);
  });
});
