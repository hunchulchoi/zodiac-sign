import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { renderResultCard } from "./render";

describe("renderResultCard", () => {
  it("renders a 1080 by 1350 PNG result card", async () => {
    const image = await renderResultCard({
      signName: "양자리",
      wish: "새로운 도전을 시작하고 싶어요",
      fortune: "새로운 시작에 용기를 더해 보세요.",
      accentColor: "#F97316",
    });

    expect(image.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    await expect(sharp(image).metadata()).resolves.toMatchObject({ width: 1080, height: 1350, format: "png" });
  });
});
