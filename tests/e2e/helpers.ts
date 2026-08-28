import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export async function authenticateUniqueVisitor(page: Page) {
  const response = await page.request.post("/api/auth/demo", { data: { persona: "starlight", subject: randomUUID() } });
  expect(response.ok()).toBeTruthy();
}

export async function completeVisitorFlow(page: Page, wish = "새로운 도전을 시작하고 싶어요") {
  await authenticateUniqueVisitor(page);
  await page.goto("/event?sign=aries&spot=tunnel-a");
  await page.getByRole("button", { name: /다음/ }).click();
  await page.getByRole("button", { name: /다음/ }).click();
  await page.getByRole("textbox", { name: /^소원/ }).fill(wish);
  await page.getByLabel(/필수.*이벤트 참여/).check();
  await page.getByRole("button", { name: /다음/ }).click();
  await page.getByRole("button", { name: /소원 별자리에 보내기/ }).click();
  await expect(page).toHaveURL(/\/event\/result\/[0-9a-f-]+$/);
  await expect(page.getByRole("img", { name: "별자리 결과 카드" })).toBeVisible();
  return page.url().split("/").pop()!;
}
