// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventWizard } from "./event-wizard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe("EventWizard zodiac selection", () => {
  it("opens the complete participation form when a zodiac sign is selected", () => {
    render(<EventWizard authenticated={false} />);

    expect(screen.queryByRole("button", { name: /다음/ })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /양자리/ }));

    expect(screen.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /^소원/ })).toBeTruthy();
    expect(screen.getByLabelText(/필수.*이벤트 참여/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "내 혜택을 보관할게요" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /이벤트 참여하기/ }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByLabelText("진행 단계 2/2")).toBeTruthy();
  });

  it("shows guidance immediately for a sign-specific QR entry", () => {
    render(<EventWizard initialSign="leo" authenticated={false} />);

    expect(screen.getByRole("heading", { name: "별빛이 건네는 오늘의 안내" })).toBeTruthy();
    expect(screen.getByText("사자자리")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /^소원/ })).toBeTruthy();
  });
});
