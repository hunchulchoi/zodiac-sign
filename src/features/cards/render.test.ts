import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { renderResultCard } from "./render";

describe("renderResultCard", () => {
  it("renders a 1080 by 1350 PNG result card", async () => {
    const image = await renderResultCard({
      signSlug: "aries",
      signName: "양자리",
      participatedAt: new Date("2026-11-12T06:24:00.000Z"),
      wish: "새로운 도전을 시작하고 싶어요",
      fortune: "새로운 시작에 용기를 더해 보세요.",
      accentColor: "#F97316",
    });

    expect(image.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    await expect(sharp(image).metadata()).resolves.toMatchObject({ width: 1080, height: 1350, format: "png" });
  });

  it("renders a distinct constellation image for the selected zodiac sign", async () => {
    const common = {
      signName: "별자리",
      participatedAt: new Date("2026-11-12T06:24:00.000Z"),
      wish: "행복한 하루",
      fortune: "오늘의 행운을 만나 보세요.",
      accentColor: "#FBBF24",
    };
    const leo = await renderResultCard({ ...common, signSlug: "leo" });
    const aries = await renderResultCard({ ...common, signSlug: "aries" });
    const constellationRegion = { left: 390, top: 210, width: 300, height: 230 };
    const leoPixels = await sharp(leo).extract(constellationRegion).raw().toBuffer();
    const ariesPixels = await sharp(aries).extract(constellationRegion).raw().toBuffer();

    expect(leoPixels.equals(ariesPixels)).toBe(false);
  });

  it("prints the original participation time in the card footer", async () => {
    const common = {
      signSlug: "leo" as const,
      signName: "사자자리",
      wish: "행복한 하루",
      fortune: "오늘의 행운을 만나 보세요.",
      accentColor: "#FBBF24",
    };
    const afternoon = await renderResultCard({ ...common, participatedAt: new Date("2026-11-12T06:24:00.000Z") });
    const evening = await renderResultCard({ ...common, participatedAt: new Date("2026-11-12T12:24:00.000Z") });
    const footerRegion = { left: 250, top: 1190, width: 580, height: 120 };
    const afternoonPixels = await sharp(afternoon).extract(footerRegion).raw().toBuffer();
    const eveningPixels = await sharp(evening).extract(footerRegion).raw().toBuffer();

    expect(afternoonPixels.equals(eveningPixels)).toBe(false);
  });
});
