import { baseLocale } from "@runsheet/i18n2/runtime";
import { describe, expect, it } from "vitest";
import { localeFromPathname, localeHref, locales, privacyHref } from "./i18n";

describe("apps/web locale adapter", () => {
  it("exposes en + nl with en as default", () => {
    expect([...locales]).toEqual(["en", "nl"]);
    expect(baseLocale).toBe("en");
  });

  it("maps locales to their home path", () => {
    expect(localeHref("en")).toBe("/");
    expect(localeHref("nl")).toBe("/nl");
  });

  it("maps locales to their privacy path", () => {
    expect(privacyHref("en")).toBe("/privacy");
    expect(privacyHref("nl")).toBe("/nl/privacy");
  });

  it("resolves the active locale from a pathname", () => {
    expect(localeFromPathname("/")).toBe("en");
    expect(localeFromPathname("/404")).toBe("en");
    expect(localeFromPathname("/nl")).toBe("nl");
    expect(localeFromPathname("/nl/")).toBe("nl");
    expect(localeFromPathname("/nl/anything")).toBe("nl");
    expect(localeFromPathname("/nlx")).toBe("en");
  });
});
