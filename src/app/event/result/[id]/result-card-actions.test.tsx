// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResultCardActions } from "./result-card-actions";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ResultCardActions", () => {
  it("continues from a completed result to the owned coupon page", () => {
    render(<ResultCardActions participationId="participation-1" imageUrl="/api/participations/participation-1/card/image" failed={false} couponRedeemed={false} />);
    const save = screen.getByRole("button", { name: "카드 저장하기" });
    const instagram = screen.getByRole("button", { name: "인스타그램 공유하기" });
    const coupon = screen.getByRole("link", { name: /현장 쿠폰 받기/ });
    expect(save.querySelector('[data-icon="download"]')).toBeTruthy();
    expect(instagram.querySelector('[data-icon="instagram"]')).toBeTruthy();
    expect(coupon.querySelector('[data-icon="ticket"]')).toBeTruthy();
    expect(coupon.getAttribute("href")).toBe("/event/coupon/participation-1");
    expect(screen.getByText("저장이 안 되면 이미지를 길게 눌러 주세요.")).toBeTruthy();
  });

  it("replaces the coupon link with a completed state after redemption", () => {
    render(<ResultCardActions participationId="participation-1" imageUrl="/api/participations/participation-1/card/image" failed={false} couponRedeemed />);

    expect(screen.queryByRole("link", { name: /현장 쿠폰 받기/ })).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("현장 쿠폰 사용 완료");
  });

  it("copies the caption and opens image sharing from the Instagram action", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText }, canShare: () => true, share });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new Blob(["card"], { type: "image/png" }), { status: 200 })));
    render(<ResultCardActions participationId="participation-1" imageUrl="/card.png" failed={false} couponRedeemed={false} />);

    fireEvent.click(screen.getByRole("button", { name: "인스타그램 공유하기" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining("#별자리소원이벤트")));
    await waitFor(() => expect(share).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining("#별자리소원이벤트") })));
    expect((await screen.findByRole("status")).textContent).toContain("해시태그가 복사되었어요. 인스타그램에서 붙여넣기 해주세요.");
  });

  it("offers a Korean retry action when card generation failed", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);
    render(<ResultCardActions participationId="participation-1" failed couponRedeemed={false} />);
    fireEvent.click(screen.getByRole("button", { name: "카드 다시 만들기" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/participations/participation-1/card", { method: "POST" }));
    await expect(screen.findByText("카드를 다시 만들지 못했습니다. 잠시 후 다시 시도해 주세요.")).resolves.toBeTruthy();
  });
});
