import { chromium } from "@playwright/test";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const portfolioDir = path.resolve(scriptDir, "..");
const htmlPath = path.join(portfolioDir, "slides.html");
const outputDir = path.join(portfolioDir, "rendered");
const disclaimer = "본 화면과 콘텐츠는 프로젝트 이해를 돕기 위해 임의로 구성한 예시이며, 실제 구축 시 요구사항과 디자인에 따라 모두 변경 가능합니다.";

async function pngSize(file) {
  const data = await readFile(file);
  if (data.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error(`${file} is not PNG`);
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const slides = page.locator(".slide");
  const count = await slides.count();
  if (count !== 12) throw new Error(`Expected 12 slides, found ${count}`);
  const disclaimerCount = await page.locator(".disclaimer").count();
  if (disclaimerCount !== 12) throw new Error(`Expected 12 disclaimers, found ${disclaimerCount}`);
  const exactDisclaimers = await page.locator(".disclaimer").allTextContents();
  if (exactDisclaimers.some((text) => text.trim() !== disclaimer)) throw new Error("Disclaimer copy mismatch");
  const unloaded = await page.locator("img").evaluateAll((images) => images.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute("src")));
  if (unloaded.length) throw new Error(`Unloaded images: ${unloaded.join(", ")}`);

  const screenshotCoverage = await page.locator(".screen-slide").evaluateAll((nodes) => nodes.map((slide) => {
    const slideNo = slide.getAttribute("data-slide");
    const selector = ["04", "05", "06", "07"].includes(slideNo)
      ? ".capture-frame"
      : slideNo === "08"
        ? ".browser"
        : slideNo === "10"
          ? ".admin-frame"
          : ".admin-shot";
    const area = [...slide.querySelectorAll(selector)].reduce((sum, element) => {
      const rect = element.getBoundingClientRect();
      return sum + rect.width * rect.height;
    }, 0);
    return { slide: slideNo, ratio: area / (1600 * 900) };
  }));
  const insufficientCoverage = screenshotCoverage.filter(({ ratio }) => ratio < .6);
  if (insufficientCoverage.length) {
    throw new Error(`Screenshot area below 60%: ${insufficientCoverage.map(({ slide, ratio }) => `${slide}=${(ratio * 100).toFixed(1)}%`).join(", ")}`);
  }

  const issues = await page.locator(".slide").evaluateAll((nodes) => nodes.flatMap((slide, slideIndex) => {
    const s = slide.getBoundingClientRect();
    const problems = [];
    if (Math.round(s.width) !== 1600 || Math.round(s.height) !== 900) problems.push(`slide ${slideIndex + 1}: ${s.width}x${s.height}`);
    for (const el of slide.querySelectorAll("h1,h2,h3,p,li,span,strong,b,em,code")) {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || r.width === 0 || r.height === 0) continue;
      if (r.left < s.left - .5 || r.top < s.top - .5 || r.right > s.right + .5 || r.bottom > s.bottom + .5) {
        problems.push(`slide ${slideIndex + 1}: out-of-bounds ${el.tagName} '${(el.textContent || "").trim().slice(0, 36)}'`);
      }
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        problems.push(`slide ${slideIndex + 1}: overflow ${el.tagName} '${(el.textContent || "").trim().slice(0, 36)}'`);
      }
    }
    return problems;
  }));
  if (issues.length) throw new Error(`Layout validation failed:\n${issues.join("\n")}`);

  for (let index = 0; index < count; index += 1) {
    const slide = slides.nth(index);
    const output = path.join(outputDir, `slide-${String(index + 1).padStart(2, "0")}.png`);
    await slide.screenshot({ path: output });
    const [width, height] = await pngSize(output);
    const info = await stat(output);
    if (width !== 1600 || height !== 900 || !info.size) throw new Error(`Invalid render ${path.basename(output)}: ${width}x${height}, ${info.size} bytes`);
  }
  console.log(JSON.stringify({ status: "ok", slides: count, disclaimers: disclaimerCount, images: await page.locator("img").count(), dimensions: "1600x900", layoutIssues: 0, screenshotCoverage: screenshotCoverage.map(({ slide, ratio }) => ({ slide, percent: Number((ratio * 100).toFixed(1)) })) }, null, 2));
} finally {
  await browser.close();
}
