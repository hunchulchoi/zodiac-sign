import { expect, test } from "@playwright/test";

test("admin sees authenticated live reporting", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("이메일").fill("admin@zodiac-event.local");
  await page.getByLabel("비밀번호").fill(process.env.DEMO_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "관리자 로그인" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "별빛 정원 운영 현황" })).toBeVisible();
  await expect(page.getByLabel("핵심 집계")).toContainText("쿠폰 잔여");
  const response = await page.request.get("/api/admin/stats");
  expect(response.ok()).toBeTruthy();
  const stats = await response.json();
  expect(stats.zodiac).toHaveLength(12);
  expect(stats.hourly).toHaveLength(24);
});
