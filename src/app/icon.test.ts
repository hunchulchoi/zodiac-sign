import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("app favicon", () => {
  it("uses the requested star emoji", async () => {
    const icon = await readFile(new URL("./icon.svg", import.meta.url), "utf8");
    const cacheBustedIcon = await readFile(
      new URL("../../public/star-icon.svg", import.meta.url),
      "utf8",
    );

    expect(icon).toContain("🌟");
    expect(cacheBustedIcon).toContain("🌟");
  });
});
