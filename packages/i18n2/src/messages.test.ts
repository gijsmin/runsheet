import { describe, expect, it } from "vitest";
import { m } from "./messages.js";
import { baseLocale, isLocale, locales } from "./runtime.js";

describe("@runsheet/i18n2", () => {
  it("compiles both locales and resolves per-call locale", () => {
    expect(m.web_hero_badge({}, { locale: "en" })).toBe("Launching soon");
    expect(m.web_hero_badge({}, { locale: "nl" })).toBe("Binnenkort live");
  });

  it("exposes common, seo, web, not-found, and privacy domains as one flat keyspace", () => {
    expect(m.seo_web_title({}, { locale: "en" })).toContain("Runsheet");
    expect(m.common_coming_soon({}, { locale: "nl" })).toBe("Binnenkort");
    expect(m.not_found_status({}, { locale: "nl" })).toBe(
      "Geen overeenkomend record gevonden",
    );
    expect(m.privacy_badge({}, { locale: "en" })).toBe("Privacy");
  });

  it("ships the configured locales", () => {
    expect([...locales]).toEqual(["en", "nl"]);
    expect(baseLocale).toBe("en");
    expect(isLocale("nl")).toBe(true);
    expect(isLocale("de")).toBe(false);
  });
});
