// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { ResultCardActions } from "./result-card-actions";

describe("ResultCardActions", () => {
  it("does not expose a dead coupon link before coupon issuance exists", () => {
    render(<ResultCardActions participationId="participation-1" imageUrl="/api/participations/participation-1/card/image" failed={false} />);
    const coupon = screen.getByRole("button", { name: /쿠폰 준비 중/ }) as HTMLButtonElement;
    expect(coupon.disabled).toBe(true);
    expect(coupon.getAttribute("href")).toBeNull();
  });
});
