import assert from "node:assert/strict";
import test from "node:test";

import { parsePngSize, requiredCaptureNames, requiredRenderNames } from "./verify-portfolio.mjs";

test("PNG IHDR dimensions are read without decoding image pixels", () => {
  const png = Buffer.alloc(24);
  Buffer.from("89504e470d0a1a0a", "hex").copy(png);
  png.writeUInt32BE(1600, 16);
  png.writeUInt32BE(900, 20);
  assert.deepEqual(parsePngSize(png), { width: 1600, height: 900 });
});

test("required artifact names are exact and ordered", () => {
  assert.equal(requiredCaptureNames.length, 8);
  assert.equal(requiredRenderNames.length, 12);
  assert.equal(requiredRenderNames[0], "slide-01.png");
  assert.equal(requiredRenderNames.at(-1), "slide-12.png");
});
