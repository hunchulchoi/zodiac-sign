import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { ZodiacSign } from "@/features/zodiac/catalog";
import { CONSTELLATION_ART } from "@/features/zodiac/constellation";
import { wrapKorean } from "./wrap-korean";

export type ResultCardRenderInput = {
  signSlug: ZodiacSign["slug"];
  signName: string;
  participatedAt: Date;
  wish: string;
  fortune: string;
  accentColor: string;
};

const FONT_PATH = path.join(process.cwd(), "src/assets/fonts/NotoSansKR-Bold.woff2");

function escapeXml(value: string) {
  return value.replace(/[<>&"']/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character] ?? character);
}

function textLines(lines: string[], startY: number, className: string) {
  return lines.map((line, index) => `<text x="540" y="${startY + index * 76}" class="${className}">${escapeXml(line)}</text>`).join("");
}

function participationTimestamp(value: Date) {
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}. ${part("month")}. ${part("day")}. ${part("dayPeriod")} ${part("hour")}:${part("minute")}`;
}

export async function renderResultCard(input: ResultCardRenderInput): Promise<Buffer> {
  const font = await readFile(FONT_PATH);
  const encodedFont = font.toString("base64");
  const wish = wrapKorean(input.wish, 15, 3);
  const fortune = wrapKorean(input.fortune, 21, 3);
  const accent = /^#[0-9a-f]{6}$/iu.test(input.accentColor) ? input.accentColor : "#D5AE58";
  const constellation = CONSTELLATION_ART[input.signSlug];
  const constellationStars = constellation.stars.map(([x, y], index) => `<circle cx="${x}" cy="${y}" r="${index === 1 ? 1.5 : 1.8}"/>`).join("");
  const participatedAt = participationTimestamp(input.participatedAt);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <style>@font-face { font-family: 'Noto Sans KR'; src: url(data:font/woff2;base64,${encodedFont}) format('woff2'); } text { font-family: 'Noto Sans KR', 'Noto Sans CJK KR', sans-serif; text-anchor: middle; } .label { fill: #F7E7BD; font-size: 30px; font-weight: 700; letter-spacing: 7px; } .sign { fill: #FFF9EB; font-size: 88px; font-weight: 700; } .wish { fill: #FFFDF6; font-size: 59px; font-weight: 700; } .fortune { fill: #E4E9FF; font-size: 37px; font-weight: 700; } .timestamp { fill: #E4E9FF; font-size: 25px; font-weight: 700; letter-spacing: 2px; } .small { fill: #F7E7BD; font-size: 24px; font-weight: 700; letter-spacing: 3px; }</style>
        <radialGradient id="sky" cx="50%" cy="0%"><stop stop-color="#344782"/><stop offset=".53" stop-color="#151D48"/><stop offset="1" stop-color="#090D25"/></radialGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="12" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <linearGradient id="card" x1="0" x2="1"><stop stop-color="${accent}" stop-opacity=".88"/><stop offset="1" stop-color="#F7E7BD" stop-opacity=".62"/></linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#sky)"/>
      <circle cx="170" cy="165" r="3" fill="#fff"/><circle cx="872" cy="198" r="5" fill="#fff"/><circle cx="963" cy="410" r="2" fill="#fff"/><circle cx="116" cy="745" r="4" fill="#fff"/><circle cx="884" cy="1110" r="3" fill="#fff"/><circle cx="214" cy="1218" r="2" fill="#fff"/>
      <circle cx="540" cy="375" r="188" fill="none" stroke="url(#card)" stroke-width="2" opacity=".7"/><circle cx="540" cy="375" r="130" fill="${accent}" opacity=".15" filter="url(#glow)"/>
      <text x="540" y="156" class="label">ZODIAC WISH EVENT</text>
      <g transform="translate(415 220) scale(5.2)" fill="${accent}" stroke="#FFF9EB" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)">
        <path d="${constellation.path}" fill="none"/>
        ${constellationStars}
      </g>
      <text x="540" y="505" class="sign">${escapeXml(input.signName)}</text>
      <path d="M310 560 H770" stroke="url(#card)" stroke-width="2"/>
      <text x="540" y="638" class="label">MY WISH</text>
      ${textLines(wish, 735, "wish")}
      <rect x="116" y="990" width="848" height="194" rx="36" fill="#FFFFFF" fill-opacity=".08" stroke="#FFFFFF" stroke-opacity=".18"/>
      ${textLines(fortune, 1065, "fortune")}
      <text x="540" y="1230" class="timestamp">${escapeXml(participatedAt)}</text>
      <text x="540" y="1282" class="small">오늘의 별빛을 간직하세요 ✦</text>
    </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}
