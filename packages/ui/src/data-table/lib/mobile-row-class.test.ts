import { describe, expect, it } from "vitest";
import { getGeneratedMobileRowBaseClassName } from "./mobile-row-class";

describe("getGeneratedMobileRowBaseClassName", () => {
  it("keeps static mobile rows responsible for the last border", () => {
    expect(
      getGeneratedMobileRowBaseClassName({
        variant: "card",
        virtualized: false,
      }),
    ).toContain("last:border-b-0");
  });

  it("does not apply last-row cleanup to virtualized mobile rows", () => {
    expect(
      getGeneratedMobileRowBaseClassName({
        variant: "card",
        virtualized: true,
      }),
    ).not.toContain("last:border-b-0");
  });
});
