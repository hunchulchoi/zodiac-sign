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
});
