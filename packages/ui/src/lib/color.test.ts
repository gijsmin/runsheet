import { describe, expect, it } from "vitest";
import {
  hexToHsv,
  hexToRgb,
  hsvToHex,
  isLightColor,
  normalizeHex,
  rgbToHex,
} from "./color";

describe("color conversions", () => {
  it("round-trips colours through HSV within 1/255 per channel", () => {
    for (const hex of [
      "#FF0000",
      "#00FF00",
      "#0000FF",
      "#1E5C7E",
      "#F4F3EF",
      "#6B7280",
      "#E7E4DD",
    ]) {
      const [r, g, b] = hexToRgb(hex);
      const back = hexToRgb(hsvToHex(...hexToHsv(hex)));
      expect(Math.abs(back[0] - r)).toBeLessThanOrEqual(1);
      expect(Math.abs(back[1] - g)).toBeLessThanOrEqual(1);
      expect(Math.abs(back[2] - b)).toBeLessThanOrEqual(1);
    }
  });

  it("normalizes 3-digit and lowercase hexes", () => {
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex("#f4f3ef")).toBe("#F4F3EF");
    expect(normalizeHex("  #1e5c7e ")).toBe("#1E5C7E");
    expect(normalizeHex("nope")).toBeNull();
    expect(normalizeHex("#12")).toBeNull();
  });

  it("formats rgb to padded uppercase hex", () => {
    expect(rgbToHex(0, 0, 0)).toBe("#000000");
    expect(rgbToHex(255, 255, 255)).toBe("#FFFFFF");
    expect(rgbToHex(30, 92, 126)).toBe("#1E5C7E");
  });

  it("detects light vs dark colours", () => {
    expect(isLightColor("#FFFFFF")).toBe(true);
    expect(isLightColor("#F4F3EF")).toBe(true);
    expect(isLightColor("#000000")).toBe(false);
    expect(isLightColor("#1E5C7E")).toBe(false);
  });
});
