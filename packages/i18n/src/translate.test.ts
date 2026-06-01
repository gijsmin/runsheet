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

  it("interpolates placeholders", () => {
    expect(translate("user.loadFailed", { message: "boom" })).toBe(
      "Failed to load user: boom",
    );
    expect(
      translate("user.greeting", { firstName: "Ada", lastName: "Lovelace" }),
    ).toBe("Welcome Ada Lovelace");
  });
});
