// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreConsole } from "./store-console";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("StoreConsole coupon processing", () => {
  it("masks coupon input and restores recent store redemptions", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ history: [
      { code: "STAR-ABCD2345", redeemedAt: "2026-08-31T04:20:00.000Z" },
    ] }), { status: 200 })));

    render(<StoreConsole slug="starlight-cafe" storeName="별빛 카페" authenticated />);

    const input = screen.getByRole("textbox", { name: "쿠폰 번호" }) as HTMLInputElement;
    expect(input.value).toBe("STAR-");
    fireEvent.change(input, { target: { value: "abcd2345" } });
    expect(input.value).toBe("STAR-ABCD-2345");
    expect(await screen.findByRole("heading", { name: "최근 사용 처리" })).toBeTruthy();
    expect(screen.getByText("STAR-ABCD-2345")).toBeTruthy();
  });

  it("clears the masked input and prepends a successful redemption", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ history: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: "REDEEMED", storeName: "별빛 카페", redeemedAt: "2026-08-31T04:30:00.000Z" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<StoreConsole slug="starlight-cafe" storeName="별빛 카페" authenticated />);
    const input = screen.getByRole("textbox", { name: "쿠폰 번호" }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "abcd2345" } });
    fireEvent.click(screen.getByRole("button", { name: "사용 완료 처리" }));

    await waitFor(() => expect(input.value).toBe("STAR-"));
    expect(screen.getByText("STAR-ABCD-2345")).toBeTruthy();
  });
});
