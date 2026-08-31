import { expect, type Page } from "@playwright/test";

export async function completeVisitorFlow(page: Page, wish = "새로운 도전을 시작하고 싶어요") {
  await page.goto("/event?sign=aries&spot=tunnel-a");
  await expect(page.getByRole("heading", { name: "내 혜택을 보관할게요" })).toHaveCount(0);
  await page.getByRole("textbox", { name: /^소원/ }).fill(wish);
  await page.getByLabel(/필수.*이벤트 참여/).check();
  await page.getByRole("button", { name: /이벤트 참여하기/ }).click();
  await expect(page).toHaveURL(/\/event\/result\/[0-9a-f-]+$/);
  await expect(page.getByRole("img", { name: "별자리 결과 카드" })).toBeVisible();
  return page.url().split("/").pop()!;
}
