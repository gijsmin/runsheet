import { describe, expect, it } from "vitest";
import { parseCheckoutRedirectParams } from "@/modules/workspaces/billing/lib/parse-checkout-redirect-params";

describe("parseCheckoutRedirectParams", () => {
  it("returns renderSuccess for ?checkout=success", () => {
    expect(parseCheckoutRedirectParams({ checkout: "success" })).toBe(
      "renderSuccess",
    );
  });

  it("returns toastCancelledAndStrip for ?checkout=cancelled", () => {
    expect(parseCheckoutRedirectParams({ checkout: "cancelled" })).toBe(
      "toastCancelledAndStrip",
    );
  });

  it("returns 'none' when the param is absent", () => {
    expect(parseCheckoutRedirectParams({})).toBe("none");
  });

  it("returns silentStrip for an unknown value", () => {
    expect(parseCheckoutRedirectParams({ checkout: "expired" })).toBe(
      "silentStrip",
    );
  });

  it("returns silentStrip for an empty checkout value", () => {
    expect(parseCheckoutRedirectParams({ checkout: "" })).toBe("silentStrip");
  });

  it("ignores other query params", () => {
    expect(
      parseCheckoutRedirectParams({
        checkout: "success",
        utm_source: "stripe",
      }),
    ).toBe("renderSuccess");
  });
});
