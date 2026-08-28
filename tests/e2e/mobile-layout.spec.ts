import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

test("event background has a subtle animated star field", async ({ page }) => {
  await page.goto("/event");

  const starField = await page.locator(".event-shell").evaluate((element) => {
    const layer = getComputedStyle(element, "::before");
    return { backgroundImage: layer.backgroundImage, animationName: layer.animationName };
  });
  expect(starField.backgroundImage).toContain("radial-gradient");
  expect(starField.animationName).toContain("starfield-twinkle");
});

test("visitor controls are keyboard reachable and touch friendly", async ({ page }) => {
  await page.goto("/event?sign=aries");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const buttons = page.locator("main").getByRole("button");
  for (let index = 0; index < await buttons.count(); index += 1) {
    const box = await buttons.nth(index).boundingBox();
    if (box) expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toBeVisible();
});

test("store and admin screens do not overflow at 375px", async ({ page }) => {
  for (const path of ["/store/seoul-garden", "/admin/login"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
