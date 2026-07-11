import { describe, expect, it } from "vitest";
import { parseThemePreference, resolveScheme } from "./theme-preference";
import { darkColors, lightColors, themeForScheme } from "./tokens";

describe("parseThemePreference", () => {
  it("accepts stored values and defaults to system", () => {
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
    expect(parseThemePreference("garbage")).toBe("system");
  });
});

describe("resolveScheme", () => {
  it("follows the device scheme when preference is system", () => {
    expect(resolveScheme("system", "dark")).toBe("dark");
    expect(resolveScheme("system", "light")).toBe("light");
    expect(resolveScheme("system", null)).toBe("light");
    expect(resolveScheme("system", undefined)).toBe("light");
  });

  it("explicit preference overrides the device scheme", () => {
    expect(resolveScheme("dark", "light")).toBe("dark");
    expect(resolveScheme("light", "dark")).toBe("light");
  });
});

describe("themeForScheme", () => {
  it("binds the matching palette — dark is a distinct palette, not inversion", () => {
    expect(themeForScheme("light").colors).toBe(lightColors);
    expect(themeForScheme("dark").colors).toBe(darkColors);
    expect(darkColors.accent).not.toBe(lightColors.accent);
    expect(darkColors.background).not.toBe("#000000");
  });
});
