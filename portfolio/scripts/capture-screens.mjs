import { createHmac } from "node:crypto";
import { mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { SignJWT } from "jose";

const configuredBaseUrl = process.env.PORTFOLIO_BASE_URL?.trim();
const baseUrl = (configuredBaseUrl || "https://zodiac.devfor.link").replace(/\/$/, "");
const outputDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../captures");
const mobile = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true };
const store = { viewport: { width: 720, height: 1000 }, deviceScaleFactor: 3 };
const admin = { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 };
const demoSubject = "demo-starlight";

const captureFiles = [
  ["landing-mobile.png", 1170, 2532],
  ["wish-mobile.png", 1170, 2532],
  ["result-mobile.png", 1170, 2532],
  ["coupon-mobile.png", 1170, 2532],
  ["store-login.png", 2160, 3000],
  ["store-console.png", 2160, 3000],
  ["admin-dashboard.png", 1440, 1000],
  ["admin-charts.png", 1440, 1000],
];

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be supplied as an environment variable.`);
  return value;
}

function demoIdentityKey(identityHmacSecret) {
  return createHmac("sha256", identityHmacSecret).update(`demo:${demoSubject}`).digest("hex");
}

async function demoIdentityToken(sessionSecret, identityHmacSecret) {
  return new SignJWT({ identityKey: demoIdentityKey(identityHmacSecret), provider: "demo" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(new TextEncoder().encode(sessionSecret));
}

async function expectVisible(locator, description) {
  await locator.first().waitFor({ state: "visible", timeout: 20_000 });
  if (await locator.count() === 0) throw new Error(`Missing expected ${description}.`);
}

async function expectInViewport(locator, description) {
  await expectVisible(locator, description);
  const box = await locator.first().boundingBox();
  const viewport = await locator.first().evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  if (!box || box.x < 0 || box.y < 0 || box.x + box.width > viewport.width || box.y + box.height > viewport.height) {
    throw new Error(`Expected ${description} to be within the viewport.`);
  }
}

async function assertNoSecretOnScreen(page, secrets) {
  const text = await page.locator("body").innerText();
  const exposed = secrets.find((secret) => secret && text.includes(secret));
  if (exposed) throw new Error("Refusing to capture a screen containing an actual credential value.");
}

async function capture(page, name, expected, secrets, urls) {
  await expectVisible(expected, `${name} heading`);
  await assertNoSecretOnScreen(page, secrets);
  const target = path.join(outputDir, name);
  await page.screenshot({ path: target });
  urls[name] = page.url();
}

async function pngMetadata(target) {
  const header = await readFile(target, { length: 24 });
  const signature = "89504e470d0a1a0a";
  if (header.subarray(0, 8).toString("hex") !== signature || header.subarray(12, 16).toString("ascii") !== "IHDR") {
    throw new Error(`Capture is not a PNG: ${path.basename(target)}`);
  }
  return { format: "png", width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

async function validateCaptures() {
  const dimensions = [];
  for (const [name, width, height] of captureFiles) {
    const target = path.join(outputDir, name);
    const info = await stat(target).catch(() => undefined);
    if (!info?.size) throw new Error(`Capture is missing or empty: ${name}`);
    const metadata = await pngMetadata(target);
    if (metadata.format !== "png" || metadata.width !== width || metadata.height !== height) {
      throw new Error(`Unexpected PNG dimensions for ${name}: ${metadata.width}×${metadata.height}.`);
    }
    dimensions.push({ name, width: metadata.width, height: metadata.height, bytes: info.size });
  }
  return dimensions;
}

async function captureVisitor(browser, token, secrets, urls) {
  const context = await browser.newContext(mobile);
  try {
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await capture(page, "landing-mobile.png", page.getByRole("heading", { name: "별이 알려주는 오늘의 행운" }), secrets, urls);

    await context.addCookies([{ name: "zodiac_identity", value: token, url: baseUrl, httpOnly: true, secure: true, sameSite: "Lax" }]);
    await page.goto(`${baseUrl}/event?sign=aries&spot=portfolio-capture`, { waitUntil: "networkidle" });
    await page.locator(".qr-entry-intro").waitFor({ state: "detached", timeout: 8_000 });
    await page.getByRole("button", { name: "데모 안내 닫기" }).click();
    await page.locator("#wish").fill("오늘도 별빛처럼 반짝이는 하루");
    await page.getByLabel(/필수.*이벤트 참여/).check();
    await page.locator("#wish").evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expectInViewport(page.locator("#wish"), "wish textarea");
    await expectInViewport(page.locator(".wish-field small"), "wish counter");
    await expectInViewport(page.getByLabel(/필수.*이벤트 참여/), "required consent");
    await expectInViewport(page.getByRole("button", { name: /이벤트 참여하기/ }), "visitor submit action");
    await capture(page, "wish-mobile.png", page.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" }), secrets, urls);
    await page.getByRole("button", { name: /이벤트 참여하기/ }).click();
    await page.waitForURL(/\/event\/result\/[0-9a-f-]+$/, { timeout: 30_000 });
    await expectVisible(page.getByRole("img", { name: "별자리 결과 카드" }), "result card image");
    await capture(page, "result-mobile.png", page.getByRole("heading", { name: "소원이 별빛이 되었어요" }), secrets, urls);

    await page.getByRole("link", { name: "현장 쿠폰 받기" }).click();
    await page.waitForURL(/\/event\/coupon\/[0-9a-f-]+$/, { timeout: 20_000 });
    await expectVisible(page.getByTestId("coupon-code"), "coupon code");
    await capture(page, "coupon-mobile.png", page.getByRole("heading", { name: "별빛 쿠폰이 도착했어요" }), secrets, urls);
  } finally {
    await context.close();
  }
}

async function captureStore(browser, secrets, urls) {
  const context = await browser.newContext(store);
  try {
    const page = await context.newPage();
    await page.goto(`${baseUrl}/store/seoul-garden`, { waitUntil: "networkidle" });
    await expectVisible(page.getByRole("heading", { name: "서울 별빛정원점" }), "store login heading");
    await capture(page, "store-login.png", page.getByRole("heading", { name: "서울 별빛정원점" }), secrets, urls);
    await page.getByLabel("직원 PIN").fill(required("DEMO_STORE_PIN"));
    await page.getByRole("button", { name: "직원 인증" }).click();
    await page.waitForLoadState("networkidle");
    await expectVisible(page.getByLabel("쿠폰 번호"), "authenticated store console");
    await expectVisible(page.getByRole("heading", { name: "최근 사용 처리" }), "recent redemption history");
    await capture(page, "store-console.png", page.getByRole("heading", { name: "최근 사용 처리" }), secrets, urls);
  } finally {
    await context.close();
  }
}

async function captureAdmin(browser, secrets, urls) {
  const context = await browser.newContext(admin);
  try {
    const page = await context.newPage();
    await page.goto(`${baseUrl}/admin/login`, { waitUntil: "networkidle" });
    await expectVisible(page.getByRole("heading", { name: "운영 현황 로그인" }), "admin login heading");
    await page.getByLabel("이메일").fill(process.env.DEMO_ADMIN_EMAIL ?? "admin@zodiac-event.local");
    await page.getByLabel("비밀번호").fill(required("DEMO_ADMIN_PASSWORD"));
    await page.getByRole("button", { name: "관리자 로그인" }).click();
    await page.waitForURL(`${baseUrl}/admin`, { timeout: 20_000 });
    await expectVisible(page.getByRole("heading", { name: "별빛 정원 운영 현황" }), "admin dashboard");
    await capture(page, "admin-dashboard.png", page.getByRole("heading", { name: "별빛 정원 운영 현황" }), secrets, urls);

    const chartHeading = page.getByRole("heading", { name: /시간대별 전환 흐름/ });
    await expectVisible(chartHeading, "admin chart heading");
    await page.locator(".admin-grid").evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.waitForFunction(() => window.scrollY > 0);
    await capture(page, "admin-charts.png", chartHeading, secrets, urls);
  } finally {
    await context.close();
  }
}

async function main() {
  const sessionSecret = required("SESSION_SECRET");
  const identityHmacSecret = required("IDENTITY_HMAC_SECRET");
  const storePin = required("DEMO_STORE_PIN");
  const adminPassword = required("DEMO_ADMIN_PASSWORD");
  const urls = {};
  const token = await demoIdentityToken(sessionSecret, identityHmacSecret);
  await mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    await captureVisitor(browser, token, [sessionSecret, identityHmacSecret, storePin, adminPassword], urls);
    await captureStore(browser, [sessionSecret, identityHmacSecret, storePin, adminPassword], urls);
    await captureAdmin(browser, [sessionSecret, identityHmacSecret, storePin, adminPassword], urls);
  } finally {
    await browser.close();
  }
  const captures = await validateCaptures();
  console.log(JSON.stringify({ status: "ok", captures, urls, stateMutation: "Restored or created the fixed demo-starlight participation; issued its coupon without redeeming it." }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
