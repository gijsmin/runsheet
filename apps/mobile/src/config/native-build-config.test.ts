import { describe, expect, it } from "vitest";
import appConfig from "../../app.config";
import packageJson from "../../package.json";

describe("local native build scripts", () => {
  it.each(["ios", "android"] as const)(
    "disables Sentry uploads for %s development builds",
    (platform) => {
      expect(packageJson.scripts[platform]).toContain(
        "SENTRY_DISABLE_AUTO_UPLOAD=true",
      );
    },
  );
});

describe("app config", () => {
  it("leaves orientation unlocked so width classes drive layout", () => {
    expect(appConfig.orientation).toBe("default");
  });
});
