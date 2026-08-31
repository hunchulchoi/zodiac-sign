import { expect, test } from "@playwright/test";
import { completeVisitorFlow } from "./helpers";

test("visitor completes without login and restores one coupon in the same browser", async ({ page, browser }) => {
  const participationId = await completeVisitorFlow(page);
  await page.goto("/event");
  await expect(page).toHaveURL(`/event/result/${participationId}`);
  await page.getByRole("link", { name: "현장 쿠폰 받기" }).click();
  await expect(page.getByText("직원 확인용", { exact: true })).toBeVisible();
  await expect(page.getByText(/계산 시 직원에게 보여주세요.*고객 직접 조작 불필요/)).toBeVisible();
  const coupon = page.getByTestId("coupon-code");
  await expect(coupon).toBeVisible();
  const code = await coupon.textContent();
  await page.reload();
  await expect(coupon).toHaveText(code!);

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await otherPage.goto(`/event/result/${participationId}`);
  await expect(otherPage).toHaveURL(/\/event\?restoreInvalid=1$/);
  await otherContext.close();
});

test("invalid QR falls back to sign selection without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/event?sign=not-a-sign&spot=unknown");
  await expect(page.getByRole("heading", { name: "나의 별자리를 찾아볼까요?" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
