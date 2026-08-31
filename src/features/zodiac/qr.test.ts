import jsQR from "jsqr";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ZODIAC_SIGNS } from "./catalog";
import { zodiacQrDataUrl } from "./qr";

describe("zodiac QR", () => {
  it("remains decodable after the constellation badge is composited", async () => {
    const leo = ZODIAC_SIGNS.find((sign) => sign.slug === "leo");
    if (!leo) throw new Error("Leo fixture is missing.");
    const payload = "https://zodiac.devfor.link/event?sign=leo";
    const dataUrl = await zodiacQrDataUrl(payload, leo);
    const png = Buffer.from(dataUrl.split(",")[1], "base64");
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height);

    expect(decoded?.data).toBe(payload);
  });
});
