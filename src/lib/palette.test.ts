import { expect, it } from "vitest";
// @ts-expect-error The app has no Node types, and Vitest blanks a CSS import.
import { readFileSync } from "node:fs";
import { CATEGORY_COLORS, inkOf } from "./palette";

// The two files are joined only by a name built from the hex, so changing a
// palette colour would otherwise drop its pink without any error.
it("gives every category colour a pink in the Pink theme", () => {
  const css: string = readFileSync("src/index.css", "utf8");
  for (const color of CATEGORY_COLORS) {
    const name = inkOf(color).match(/^var\((--cat-[0-9a-f]{6}),/)?.[1];
    expect(css).toContain(`${name}: #`);
  }
});
