import { expect, test } from "@playwright/test";
import { completeVisitorFlow } from "./helpers";

test("store redeems a coupon exactly once", async ({ page, browser }) => {
  await completeVisitorFlow(page, "매장에서 쿠폰을 안전하게 쓰고 싶어요");
  await page.getByRole("link", { name: "현장 쿠폰 받기" }).click();
  const code = (await page.getByTestId("coupon-code").textContent())!;

  const context = await browser.newContext();
  const store = await context.newPage();
  await store.goto("/store/seoul-garden");
  await store.getByLabel("직원 PIN").fill(process.env.DEMO_STORE_PIN!);
  await store.getByRole("button", { name: "직원 인증" }).click();
  await store.waitForLoadState("networkidle");
  await store.getByLabel("쿠폰 번호").fill(code);
  const redemption = store.waitForResponse((response) => response.url().endsWith("/redeem") && response.request().method() === "POST");
  await store.getByRole("button", { name: "사용 완료 처리" }).click();
  const firstResponse = await redemption;
  expect(firstResponse.status(), await firstResponse.text()).toBe(200);
  await expect(store.getByText("사용 완료되었습니다")).toBeVisible();
  await store.getByRole("button", { name: "사용 완료 처리" }).click();
  await expect(store.getByText("이미 사용된 쿠폰입니다")).toBeVisible();
  await context.close();
});
