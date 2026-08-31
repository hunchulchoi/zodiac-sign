// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { copyTextWithFallback, downloadImageFromBlob } from "./client-actions";

afterEach(() => vi.restoreAllMocks());

describe("result card client actions", () => {
  it("uses textarea copy fallback when Clipboard API is unavailable", async () => {
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
    expect(await copyTextWithFallback("#별자리소원이벤트")).toBe(true);
    expect(execCommand).toHaveBeenCalledWith("copy");
  });

  it("downloads a fetched image through a same-origin blob URL", async () => {
    const createObjectURL = vi.fn(() => "blob:card");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    const fetchImage = vi.fn(async () => new Response(new Blob(["png"], { type: "image/png" }), { status: 200 }));

    await expect(downloadImageFromBlob("/api/participations/id/card/image", fetchImage)).resolves.toBe(true);
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:card");
  });
});
