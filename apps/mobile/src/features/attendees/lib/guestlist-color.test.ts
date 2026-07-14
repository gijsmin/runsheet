import { describe, expect, it } from "vitest";
import { guestlistPalette } from "@/theme/tokens";
import { guestlistBarColor } from "./guestlist-color";

const NEUTRAL = "#888888";

describe("guestlistBarColor", () => {
  it("passes through a valid server-set hex", () => {
    expect(guestlistBarColor("gl-1", "#AABBCC", "light", NEUTRAL)).toBe(
      "#AABBCC",
    );
  });

  it("falls back to the palette on invalid or missing color", () => {
    const color = guestlistBarColor("gl-1", "not-a-hex", "light", NEUTRAL);
    expect(guestlistPalette.light).toContain(color);
    expect(guestlistBarColor("gl-1", null, "dark", NEUTRAL)).toBeTypeOf(
      "string",
    );
  });

  it("is deterministic for a given id, independent of scheme table", () => {
    const a = guestlistBarColor("workspace/vip", null, "light", NEUTRAL);
    const b = guestlistBarColor("workspace/vip", null, "light", NEUTRAL);
    expect(a).toBe(b);
  });

  it("returns neutral when there is no id and no color", () => {
    expect(guestlistBarColor(null, null, "light", NEUTRAL)).toBe(NEUTRAL);
  });

  it("distributes across the palette", () => {
    const seen = new Set(
      Array.from({ length: 40 }, (_, index) =>
        guestlistBarColor(`gl-${index}`, null, "light", NEUTRAL),
      ),
    );
    // A hash over 40 ids should touch several distinct hues, not collapse to one.
    expect(seen.size).toBeGreaterThan(3);
  });
});
