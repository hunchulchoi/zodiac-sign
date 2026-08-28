import { expect, test } from "@playwright/test";
import { completeVisitorFlow } from "./helpers";

test("visitor receives and restores one coupon", async ({ page }) => {
  await completeVisitorFlow(page);
  await page.getByRole("link", { name: "현장 쿠폰 받기" }).click();
  const coupon = page.getByTestId("coupon-code");
  await expect(coupon).toBeVisible();
  const code = await coupon.textContent();
  await page.reload();
  await expect(coupon).toHaveText(code!);
});

test("invalid QR falls back to sign selection without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/event?sign=not-a-sign&spot=unknown");
  await expect(page.getByRole("heading", { name: "나의 별자리를 찾아볼까요?" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
