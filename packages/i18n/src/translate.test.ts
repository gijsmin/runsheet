import { describe, expect, it } from "vitest";
import { type TranslationKey, translate } from "./index";

describe("translate", () => {
  it("resolves a nested key", () => {
    expect(translate("common.save")).toBe("Save");
    expect(translate("app.title")).toBe("Runsheet");
  });

  it("returns the key when a value is missing at runtime", () => {
    expect(translate("missing.path" as TranslationKey)).toBe("missing.path");
  });

  it("leaves a placeholder uninterpolated when its value is missing", () => {
    expect(translate("user.loadFailed", {})).toBe(
      "Failed to load user: {message}",
    );
  });

  it("returns the key when a nested segment is missing", () => {
    expect(translate("user.nonexistent" as TranslationKey)).toBe(
      "user.nonexistent",
    );
  });

  it("stringifies numeric placeholder values", () => {
    expect(translate("user.loadFailed", { message: 500 })).toBe(
      "Failed to load user: 500",
    );
  });

  it("interpolates placeholders", () => {
    expect(translate("user.loadFailed", { message: "boom" })).toBe(
      "Failed to load user: boom",
    );
    expect(
      translate("user.greeting", { firstName: "Ada", lastName: "Lovelace" }),
    ).toBe("Welcome Ada Lovelace");
  });
});
