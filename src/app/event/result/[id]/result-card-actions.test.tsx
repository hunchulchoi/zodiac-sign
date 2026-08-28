// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { ResultCardActions } from "./result-card-actions";

describe("ResultCardActions", () => {
  it("continues from a completed result to the owned coupon page", () => {
    render(<ResultCardActions participationId="participation-1" imageUrl="/api/participations/participation-1/card/image" failed={false} />);
    const coupon = screen.getByRole("link", { name: /현장 쿠폰 받기/ });
    expect(coupon.getAttribute("href")).toBe("/event/coupon/participation-1");
  });
});
