// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("React", React);

describe("home zodiac QR kit", () => {
  afterEach(cleanup);

  it("shows twelve downloadable QR codes that deep-link to each zodiac flow", async () => {
    const { default: HomePage } = await import("./page");
    render(await HomePage());

    const qrImages = screen.getAllByRole("img", { name: /현장 진입 QR/ });
    const downloads = screen.getAllByRole("link", { name: /QR PNG 저장/ });
    expect(qrImages).toHaveLength(12);
    expect(downloads).toHaveLength(12);
    expect(screen.getByRole("link", { name: "사자자리 이벤트 열기" }).getAttribute("href")).toBe("https://zodiac.devfor.link/event?sign=leo");
    expect(qrImages.every((image) => image.getAttribute("src")?.startsWith("data:image/png;base64,"))).toBe(true);
    expect(new Set(qrImages.map((image) => image.getAttribute("src"))).size).toBe(12);
    expect(downloads.every((link) => link.hasAttribute("download"))).toBe(true);
  });

  it("places the zodiac QR kit above the demo navigation", async () => {
    const { default: HomePage } = await import("./page");
    render(await HomePage());
    const qrHeading = screen.getByRole("heading", { name: "별자리 현장 QR 12종" });
    const demoNavigation = screen.getByRole("navigation", { name: "데모 선택" });

    expect(qrHeading.compareDocumentPosition(demoNavigation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("announces that the landing page is a non-production demo before the event title", async () => {
    const { default: HomePage } = await import("./page");
    render(await HomePage());
    const notice = screen.getByRole("complementary", { name: "데모 안내" });
    const title = screen.getByRole("heading", { name: "별이 알려주는 오늘의 행운" });

    expect(notice.textContent).toContain("테스트용 데모 페이지입니다");
    expect(notice.textContent).toContain("실제 행사·쿠폰으로 사용할 수 없습니다");
    expect(notice.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("groups the twelve zodiac QR codes into three rows of four", async () => {
    const { default: HomePage } = await import("./page");
    render(await HomePage());
    const rows = screen.getAllByRole("list", { name: /별자리 QR [123]행/ });

    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.querySelectorAll("article").length)).toEqual([4, 4, 4]);
  });

  it("publishes the approved demo-only store and admin access details", async () => {
    const { default: HomePage } = await import("./page");
    render(await HomePage());

    const access = screen.getByRole("complementary", { name: "데모 접속 정보" });
    expect(access.textContent).toContain("PIN 261112");
    expect(access.textContent).toContain("admin@zodiac-event.local");
    expect(access.textContent).toContain("StarDemo2026!");
    expect(screen.getByRole("link", { name: "매장 데모 열기" }).getAttribute("href")).toBe("/store/seoul-garden");
    expect(screen.getByRole("link", { name: "관리자 데모 열기" }).getAttribute("href")).toBe("/admin");
  });
});
