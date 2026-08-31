import QRCode from "qrcode";
import sharp from "sharp";
import type { ZodiacSign } from "./catalog";
import { CONSTELLATION_ART } from "./constellation";

export async function zodiacQrDataUrl(payload: string, sign: ZodiacSign): Promise<string> {
  const qr = await QRCode.toBuffer(payload, {
    type: "png",
    errorCorrectionLevel: "H",
    margin: 2,
    width: 720,
    color: { dark: "#10152F", light: "#FFFAF0" },
  });
  const art = CONSTELLATION_ART[sign.slug];
  const stars = art.stars
    .map(([x, y], index) => `<circle cx="${x}" cy="${y}" r="${index === 1 ? 1.7 : 2}"/>`)
    .join("");
  const badge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88">
    <circle cx="44" cy="44" r="42" fill="#FFFAF0" stroke="${sign.accentColor}" stroke-width="4"/>
    <g transform="translate(20 20)" fill="${sign.accentColor}" stroke="#10152F" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
      <path d="${art.path}" fill="none"/>
      ${stars}
    </g>
  </svg>`);
  const branded = await sharp(qr).composite([{ input: badge, gravity: "centre" }]).png().toBuffer();
  return `data:image/png;base64,${branded.toString("base64")}`;
}
