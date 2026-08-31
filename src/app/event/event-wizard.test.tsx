// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventWizard } from "./event-wizard";

const { pushMock, replaceMock } = vi.hoisted(() => ({ pushMock: vi.fn(), replaceMock: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock, replace: replaceMock }) }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  pushMock.mockReset();
  replaceMock.mockReset();
});

describe("EventWizard zodiac selection", () => {
  it("keeps a QR-linked zodiac intro readable before revealing the flow", () => {
    vi.useFakeTimers();
    render(<EventWizard initialSign="leo" />);

    const intro = screen.getByRole("status");
    expect(intro.textContent).toContain("사자자리의 별빛을 발견했어요");
    expect(intro.style.position).toBe("fixed");
    act(() => vi.advanceTimersByTime(2500));
    expect(screen.getByRole("status")).toBe(intro);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).not.toBeNull();
  });

  it("skips the QR intro when reduced motion is requested", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    render(<EventWizard initialSign="leo" />);

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).not.toBeNull();
  });

  it("submits without login and stores browser recovery identifiers", async () => {
    const participationId = "11111111-1111-4111-8111-111111111111";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId }), { status: 201 })));
    render(<EventWizard initialSign="aries" />);

    expect(screen.queryByRole("heading", { name: "내 혜택을 보관할게요" })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강한 하루" } });
    fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));
    fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));

    await waitFor(() => expect(localStorage.getItem("zodiac-event-participation")).toBe(participationId));
    const deviceId = localStorage.getItem("zodiac-event-device-id");
    expect(deviceId).toMatch(/^[0-9a-f-]{36}$/i);
    const request = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][1] as RequestInit;
    expect((request.headers as Record<string, string>)["X-Zodiac-Device-Id"]).toBe(deviceId);
    expect(pushMock).toHaveBeenCalledWith(`/event/result/${participationId}`);
  });

  it("enables participation when the wish and required consent are ready", () => {
    render(<EventWizard initialSign="aries" />);
    const button = screen.getByRole("button", { name: /이벤트 참여하기/ });

    expect(button.hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강" } });
    fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));

    expect(button.hasAttribute("disabled")).toBe(false);
  });

  it("serializes the first participation across browser tabs", async () => {
    const participationId = "11111111-1111-4111-8111-111111111111";
    const requestLock = vi.fn(async (_name: string, action: () => Promise<Response>) => action());
    vi.stubGlobal("navigator", { ...navigator, locks: { request: requestLock } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId }), { status: 201 })));
    render(<EventWizard initialSign="aries" />);
    fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강한 하루" } });
    fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));
    fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith(`/event/result/${participationId}`));
    expect(requestLock).toHaveBeenCalledWith("zodiac-event-participation", expect.any(Function));
  });

  it("navigates even when local storage is unavailable", async () => {
    const participationId = "11111111-1111-4111-8111-111111111111";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId }), { status: 201 })));
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (this === localStorage) throw new Error("blocked");
      return originalSetItem.call(this, key, value);
    });
    render(<EventWizard initialSign="aries" />);
    fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "건강한 하루" } });
    fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));
    fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith(`/event/result/${participationId}`));
  });

  it("restores a valid locally stored participation", () => {
    const participationId = "11111111-1111-4111-8111-111111111111";
    localStorage.setItem("zodiac-event-participation", participationId);

    render(<EventWizard />);

    expect(replaceMock).toHaveBeenCalledWith(`/event/result/${participationId}`);
  });

  it("clears a rejected local restoration without redirecting again", () => {
    localStorage.setItem("zodiac-event-participation", "11111111-1111-4111-8111-111111111111");

    render(<EventWizard restoreInvalid />);

    expect(localStorage.getItem("zodiac-event-participation")).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows a distinct constellation image for every zodiac choice", () => {
    const { container } = render(<EventWizard />);
    const images = [...container.querySelectorAll<SVGElement>("[data-zodiac-image]")];

    expect(images).toHaveLength(12);
    expect(new Set(images.map((image) => image.getAttribute("data-zodiac-image"))).size).toBe(12);
    expect(new Set(images.map((image) => image.querySelector("path")?.getAttribute("d"))).size).toBe(12);
    expect(new Set(images.map((image) => [...image.querySelectorAll("circle")].map((star) => `${star.getAttribute("cx")},${star.getAttribute("cy")}`).join(" "))).size).toBe(12);
  });

  it("confirms the selected sign before opening the participation form", async () => {
    vi.useFakeTimers();
    render(<EventWizard />);

    expect(screen.queryByRole("button", { name: /다음/ })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /양자리/ }));
    expect(screen.getByRole("radio", { name: /양자리/ }).getAttribute("data-selected")).toBe("true");
    expect(screen.queryByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(260));

    expect(screen.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).toBeTruthy();
    expect(screen.queryByText("참여하면 받을 수 있어요")).toBeNull();
    expect(screen.getByRole("heading", { name: "소원을 적고 이벤트에 응모하세요" })).toBeTruthy();
    expect(screen.getByText("소원 카드를 만들고 매장에서 사용할 수 있는 쿠폰을 받아보세요.")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /^소원/ })).toBeTruthy();
    expect(screen.getByLabelText(/필수.*이벤트 참여/)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "내 혜택을 보관할게요" })).toBeNull();
    expect(screen.getByRole("button", { name: /이벤트 참여하기/ }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByLabelText("진행 단계 2/2")).toBeTruthy();
  });

  it("shows guidance immediately for a sign-specific QR entry", () => {
    const { container } = render(<EventWizard initialSign="leo" />);

    expect(screen.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).toBeTruthy();
    expect(screen.getByText("사자자리")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /^소원/ })).toBeTruthy();
    expect(container.querySelector('.guidance-orbit [data-zodiac-image="leo"]')).toBeTruthy();
  });

  it("restores the wish and required consent without carrying an undefined marketing consent", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId: "participation-1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    sessionStorage.setItem("zodiac-event-draft", JSON.stringify({
      sign: "leo",
      spot: "garden-a",
      wish: "우리 가족 모두 건강하기",
      requiredConsent: true,
      optionalConsent: true,
    }));

    render(<EventWizard initialSign="leo" />);

    expect((screen.getByRole("textbox", { name: /^소원/ }) as HTMLTextAreaElement).value).toBe("우리 가족 모두 건강하기");
    expect((screen.getByLabelText(/필수.*이벤트 참여/) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByLabelText(/선택.*다음 이벤트/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string).optionalConsent).toBe(false);
  });

  it("warns as the wish approaches and reaches the 40 character limit", () => {
    render(<EventWizard initialSign="aries" />);
    const wish = screen.getByRole("textbox", { name: /^소원/ });

    fireEvent.change(wish, { target: { value: "가".repeat(35) } });
    expect(screen.getByText("35/40자").getAttribute("data-near-limit")).toBe("true");
    fireEvent.change(wish, { target: { value: "가".repeat(40) } });
    expect(screen.getByText("40/40자").getAttribute("data-at-limit")).toBe("true");
  });

  it("shows progress and a delayed-network message while submitting", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    render(<EventWizard initialSign="aries" />);
    fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "올해도 행복하기" } });
    fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));

    fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));
    expect(screen.getByText("소원을 별빛으로 엮고 있어요")).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(8_000));
    expect(screen.getByText(/시간이 조금 걸리고 있어요/)).toBeTruthy();
  });

  it("keeps the progress overlay visible while the result page is navigating", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ participationId: "participation-1" }), { status: 200 })));
    render(<EventWizard initialSign="aries" />);
    fireEvent.change(screen.getByRole("textbox", { name: /^소원/ }), { target: { value: "올해도 행복하기" } });
    fireEvent.click(screen.getByLabelText(/필수.*이벤트 참여/));

    fireEvent.click(screen.getByRole("button", { name: /이벤트 참여하기/ }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/event/result/participation-1"));
    expect(screen.getByText("소원을 별빛으로 엮고 있어요")).toBeTruthy();
  });
});
