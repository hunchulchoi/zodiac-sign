// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteFooter } from "./site-footer";

vi.stubGlobal("React", React);

describe("SiteFooter", () => {
  afterEach(cleanup);

  it("renders the footer with logo, description, and navigation links", () => {
    render(<SiteFooter />);

    expect(screen.getByRole("contentinfo", { name: "사이트 푸터" })).toBeTruthy();
    expect(screen.getByText("별자리 이벤트")).toBeTruthy();
    expect(screen.getByText("ZODIAC EVENT")).toBeTruthy();
    expect(screen.getByText(/별들이 건네는 오늘의 행운을 확인하고/)).toBeTruthy();

    expect(screen.getByRole("link", { name: "별자리 이벤트 참여" }).getAttribute("href")).toBe("/event");
    expect(screen.getByRole("link", { name: "12종 현장 QR 키트" }).getAttribute("href")).toBe("/#zodiac-qr-title");
    expect(screen.getByRole("link", { name: "매장 직원 확인 화면" }).getAttribute("href")).toBe("/store/seoul-garden");
    expect(screen.getByRole("link", { name: "관리자 통계 콘솔" }).getAttribute("href")).toBe("/admin");

    expect(screen.getByText(/본 사이트는 이벤트 및 프로모션 검토를 위한 인터랙티브 데모 시스템입니다/)).toBeTruthy();
    expect(screen.getByText(/© 2026 ZODIAC EVENT. All rights reserved./)).toBeTruthy();
  });

  it("hides navigation links when hideNav is true", () => {
    render(<SiteFooter hideNav={true} />);

    expect(screen.getByRole("contentinfo", { name: "사이트 푸터" })).toBeTruthy();
    expect(screen.getByText("별자리 이벤트")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "별자리 이벤트 참여" })).toBeNull();
    expect(screen.queryByRole("link", { name: "관리자 통계 콘솔" })).toBeNull();
    expect(screen.getByText(/© 2026 ZODIAC EVENT. All rights reserved./)).toBeTruthy();
  });
});
