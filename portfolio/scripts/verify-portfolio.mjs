import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import JSZip from "jszip";

const scriptPath = fileURLToPath(import.meta.url);
const scriptDir = path.dirname(scriptPath);
const portfolioDir = path.resolve(scriptDir, "..");
const capturesDir = path.join(portfolioDir, "captures");
const renderedDir = path.join(portfolioDir, "rendered");
const pptxPath = path.join(portfolioDir, "zodiac-event-wishket-portfolio.pptx");
const slidesHtmlPath = path.join(portfolioDir, "slides.html");

export const requiredCaptureNames = Object.freeze([
  "admin-charts.png",
  "admin-dashboard.png",
  "coupon-mobile.png",
  "landing-mobile.png",
  "result-mobile.png",
  "store-console.png",
  "store-login.png",
  "wish-mobile.png",
]);
export const requiredRenderNames = Object.freeze(
  Array.from({ length: 12 }, (_, index) => `slide-${String(index + 1).padStart(2, "0")}.png`),
);

const disclaimer = "본 화면과 콘텐츠는 프로젝트 이해를 돕기 위해 임의로 구성한 예시이며, 실제 구축 시 요구사항과 디자인에 따라 모두 변경 가능합니다.";
const requiredEditableText = [
  disclaimer,
  "별자리 현장 참여형",
  "교대 직원도 빠르게,",
  "행사 성과를",
  "발급과 사용의 신뢰성을 서버에서 지킵니다",
  "오픈 가능한 상태와 인계 기준을 명확하게",
  "https://zodiac.devfor.link/store/seoul-garden",
  "PIN 261112",
  "https://zodiac.devfor.link/admin",
  "admin@zodiac-event.local",
  "StarDemo2026!",
];
const secretNames = [
  "DB_PASSWORD",
  "S3_SECRET_ACCESS_KEY",
  "AWS_SECRET_ACCESS_KEY",
  "IDENTITY_HMAC_SECRET",
  "SESSION_SECRET",
  "KAKAO_CLIENT_SECRET",
  "DEMO_STORE_PIN",
  "DEMO_ADMIN_PASSWORD",
];

export function parsePngSize(buffer) {
  if (buffer.length < 24 || buffer.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    throw new Error("Invalid PNG signature or truncated IHDR");
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function listFiles(root, relative = "") {
  const entries = await fs.readdir(path.join(root, relative), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(root, child));
    else if (entry.isFile()) files.push(child.replaceAll(path.sep, "/"));
  }
  return files.sort();
}

async function verifyImages() {
  const capturePngs = (await fs.readdir(capturesDir)).filter((name) => name.toLowerCase().endsWith(".png")).sort();
  assert(JSON.stringify(capturePngs) === JSON.stringify(requiredCaptureNames), `Capture PNG set mismatch: ${capturePngs.join(", ")}`);
  for (const name of requiredCaptureNames) parsePngSize(await fs.readFile(path.join(capturesDir, name)));

  const renderPngs = (await fs.readdir(renderedDir)).filter((name) => name.toLowerCase().endsWith(".png")).sort();
  assert(JSON.stringify(renderPngs) === JSON.stringify(requiredRenderNames), `Rendered PNG set mismatch: ${renderPngs.join(", ")}`);
  for (const name of requiredRenderNames) {
    const size = parsePngSize(await fs.readFile(path.join(renderedDir, name)));
    assert(size.width === 1600 && size.height === 900, `${name} is ${size.width}x${size.height}; expected 1600x900`);
  }
  const contactSheet = parsePngSize(await fs.readFile(path.join(portfolioDir, "contact-sheet.png")));
  assert(contactSheet.width === 1600 && contactSheet.height === 900, `contact-sheet.png is ${contactSheet.width}x${contactSheet.height}; expected 1600x900`);
}

function relationshipBase(relName) {
  const directory = path.posix.dirname(relName);
  if (relName === "_rels/.rels") return "";
  const ownerDirectory = path.posix.dirname(directory);
  return ownerDirectory === "." ? "" : ownerDirectory;
}

async function verifyPptx() {
  const zip = await JSZip.loadAsync(await fs.readFile(pptxPath));
  const fileNames = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
  const contentTypesPart = zip.file("[Content_Types].xml");
  assert(contentTypesPart, "PPTX is missing [Content_Types].xml");
  const contentTypes = await contentTypesPart.async("string");
  const overrides = new Map([...contentTypes.matchAll(/<Override\s+PartName="\/([^"]+)"\s+ContentType="([^"]+)"\s*\/>/g)].map((m) => [m[1], m[2]]));
  const defaults = new Map([...contentTypes.matchAll(/<Default\s+Extension="([^"]+)"\s+ContentType="([^"]+)"\s*\/>/g)].map((m) => [m[1].toLowerCase(), m[2]]));
  for (const part of overrides.keys()) assert(zip.file(part), `[Content_Types].xml references missing part: ${part}`);
  for (const name of fileNames.filter((entry) => entry !== "[Content_Types].xml")) {
    const baseName = path.posix.basename(name);
    const extension = (baseName.startsWith(".") ? baseName.slice(1) : path.posix.extname(name).slice(1)).toLowerCase();
    assert(overrides.has(name) || defaults.has(extension), `Package part has no content type: ${name}`);
  }

  for (const relName of fileNames.filter((name) => name.endsWith(".rels"))) {
    const xml = await zip.file(relName).async("string");
    const base = relationshipBase(relName);
    for (const match of xml.matchAll(/<Relationship\b([^>]*)\/>/g)) {
      const attrs = match[1];
      if (/TargetMode="External"/.test(attrs)) continue;
      const target = attrs.match(/Target="([^"]+)"/)?.[1];
      assert(target, `${relName} has a relationship without Target`);
      const resolved = path.posix.normalize(path.posix.join(base, target.replace(/^\//, "")));
      assert(zip.file(resolved), `${relName} references missing part: ${resolved}`);
    }
  }

  const presentation = await zip.file("ppt/presentation.xml")?.async("string");
  assert(presentation, "PPTX is missing ppt/presentation.xml");
  const sizeMatch = presentation.match(/<p:sldSz\s+cx="(\d+)"\s+cy="(\d+)"/);
  assert(sizeMatch && Number(sizeMatch[1]) === 12192000 && Number(sizeMatch[2]) === 6858000, "PPTX slide size is not 16:9 wide (12192000x6858000 EMU)");

  const slideNames = fileNames.filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  assert(slideNames.length === 12, `Expected 12 PPT slides, found ${slideNames.length}`);
  const slideXml = [];
  for (const name of slideNames) {
    const xml = await zip.file(name).async("string");
    slideXml.push(xml);
    assert(xml.includes(disclaimer), `${name} is missing the editable disclaimer`);
    for (const block of xml.matchAll(/<(?:a|p):xfrm\b[^>]*>[\s\S]*?<\/(?:a|p):xfrm>/g)) {
      const off = block[0].match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"\s*\/>/);
      const ext = block[0].match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"\s*\/>/);
      if (!off || !ext) continue;
      const [x, y, width, height] = [off[1], off[2], ext[1], ext[2]].map(Number);
      assert(x >= 0 && y >= 0 && x + width <= 12192000 && y + height <= 6858000, `${name} contains an out-of-bounds object (${x},${y},${width},${height})`);
    }
  }
  const allEditableText = slideXml.join("\n");
  const joinedTextRuns = [...allEditableText.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)]
    .map((match) => match[1].replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">"))
    .join("");
  for (const value of requiredEditableText) {
    assert(allEditableText.includes(value) || joinedTextRuns.includes(value), `Required editable PPT text is missing: ${value}`);
  }

  const captureHashes = new Set(await Promise.all(requiredCaptureNames.map(async (name) => sha256(await fs.readFile(path.join(capturesDir, name))))));
  const renderedHashes = new Set(await Promise.all(requiredRenderNames.map(async (name) => sha256(await fs.readFile(path.join(renderedDir, name))))));
  const mediaNames = fileNames.filter((name) => name.startsWith("ppt/media/"));
  assert(mediaNames.length > 0, "PPTX contains no application capture media");
  for (const name of mediaNames) {
    const hash = sha256(await zip.file(name).async("nodebuffer"));
    assert(captureHashes.has(hash), `PPT media is not one of the eight approved captures: ${name}`);
    assert(!renderedHashes.has(hash), `Rendered slide preview was embedded in PPT: ${name}`);
  }
  return { slides: slideNames.length, media: mediaNames.length };
}

async function verifyHtmlDisclaimer() {
  const html = await fs.readFile(slidesHtmlPath, "utf8");
  const exactCount = html.split(disclaimer).length - 1;
  assert(exactCount === 12, `Expected exact disclaimer 12 times in slides.html, found ${exactCount}`);
}

async function verifyNoSensitiveArtifacts() {
  const files = await listFiles(portfolioDir);
  const forbiddenArtifact = /(?:^|\/)(?:.*(?:storage[-_]?state|cookies?|trace)|.*\.(?:har|webm|mp4|zip))$/i;
  const badArtifacts = files.filter((name) => forbiddenArtifact.test(name));
  assert(badArtifacts.length === 0, `Forbidden browser artifact(s): ${badArtifacts.join(", ")}`);
  assert(!files.some((name) => /(?:^|\/)\.env(?:\.|$)/.test(name)), "An .env file exists under portfolio/");

  const textExtensions = new Set([".md", ".mjs", ".js", ".json", ".html", ".css", ".txt", ".xml", ".yml", ".yaml"]);
  for (const name of files.filter((entry) => textExtensions.has(path.extname(entry).toLowerCase()))) {
    const content = await fs.readFile(path.join(portfolioDir, name), "utf8");
    for (const secret of secretNames) {
      const assigned = new RegExp(`(?:^|\\n)\\s*(?:export\\s+)?${secret}\\s*=\\s*([^\\s#]+)`, "g");
      for (const match of content.matchAll(assigned)) {
        const value = match[1];
        const placeholder = /^(?:<[^>]+>|\[[^\]]+\]|your_|replace_|\$\{|process\.env)/i.test(value);
        assert(placeholder, `${name} assigns a value to forbidden secret key ${secret}`);
      }
    }
  }
}

export async function verifyPortfolio() {
  await verifyImages();
  await verifyHtmlDisclaimer();
  const pptx = await verifyPptx();
  await verifyNoSensitiveArtifacts();
  return { captures: 8, renders: 12, contactSheet: "1600x900 (4x3)", dimensions: "1600x900", ...pptx, sensitiveArtifacts: 0 };
}

if (path.resolve(process.argv[1] || "") === scriptPath) {
  try {
    console.log(JSON.stringify({ status: "ok", ...await verifyPortfolio() }, null, 2));
  } catch (error) {
    console.error(`Portfolio verification failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
