// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("React", React);

const issueCoupon = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: vi.fn(() => ({ value: "signed-cookie" })) })),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/features/identity/request-identity", () => ({
  identityFromCookieValues: vi.fn(async () => ({ identityKey: "owner" })),
}));
vi.mock("@/features/coupons/service", () => ({ issueCoupon }));

describe("coupon page", () => {
  afterEach(cleanup);
  beforeEach(() => {
    issueCoupon.mockResolvedValue({
      created: false,
      coupon: {
        code: "STAR-ABCDEFGH",
        status: "ISSUED",
        issuedAt: new Date("2026-11-12T06:24:00.000Z"),
      },
    });
  });

  it("shows the same arrival title when an existing coupon is restored", async () => {
    const { default: CouponPage } = await import("./page");
    render(await CouponPage({ params: Promise.resolve({ participationId: "participation-1" }) }));

    expect(screen.getByRole("heading", { name: "별빛 쿠폰이 도착했어요" })).toBeTruthy();
    expect(screen.queryByText("내 쿠폰을 다시 불러왔어요")).toBeNull();
  });

  it("shows a scannable QR and a grouped manual-entry code", async () => {
    const { default: CouponPage } = await import("./page");
    render(await CouponPage({ params: Promise.resolve({ participationId: "participation-1" }) }));

    expect(screen.getByRole("img", { name: "쿠폰 QR 코드" }).getAttribute("src")).toMatch(/^data:image\/png;base64,/);
    expect(screen.getByText("★").classList.contains("coupon-qr-star")).toBe(true);
    expect(screen.getByTestId("coupon-code").textContent).toBe("STAR-ABCD-EFGH");
  });

  it("dims a redeemed coupon so it cannot be mistaken for an available benefit", async () => {
    issueCoupon.mockResolvedValueOnce({
      created: false,
      coupon: {
        code: "STAR-ABCDEFGH",
        status: "REDEEMED",
        issuedAt: new Date("2026-11-12T06:24:00.000Z"),
      },
    });
    const { default: CouponPage } = await import("./page");
    render(await CouponPage({ params: Promise.resolve({ participationId: "participation-1" }) }));

    expect(screen.getByRole("heading", { name: "현장 쿠폰 사용 완료" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "사용 완료된 쿠폰 QR 코드" })).toBeTruthy();
    expect(screen.getByTestId("coupon-visual").classList.contains("is-redeemed")).toBe(true);
  });
});
