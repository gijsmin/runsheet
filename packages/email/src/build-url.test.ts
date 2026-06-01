import { describe, expect, it } from "vitest";
import {
  buildEmailChangeCancelUrl,
  buildEmailChangeConfirmUrl,
  buildEmailVerifyUrl,
} from "./build-url";

describe("buildEmailVerifyUrl", () => {
  it("builds an absolute query-string verification URL", () => {
    expect(
      buildEmailVerifyUrl("https://app.runsheet.events/", "abc_123-XYZ"),
    ).toBe("https://app.runsheet.events/verify-email?token=abc_123-XYZ");
  });

  it("URL-encodes the raw token", () => {
    expect(buildEmailVerifyUrl("https://app.runsheet.events", "a+b/c")).toBe(
      "https://app.runsheet.events/verify-email?token=a%2Bb%2Fc",
    );
  });
});

describe("buildEmailChangeConfirmUrl", () => {
  it("appends intent=email_change so the shared landing route routes correctly", () => {
    expect(
      buildEmailChangeConfirmUrl("https://app.runsheet.events/", "abc_123-XYZ"),
    ).toBe(
      "https://app.runsheet.events/verify-email?token=abc_123-XYZ&intent=email_change",
    );
  });

  it("URL-encodes the raw token", () => {
    expect(
      buildEmailChangeConfirmUrl("https://app.runsheet.events", "a+b/c"),
    ).toBe(
      "https://app.runsheet.events/verify-email?token=a%2Bb%2Fc&intent=email_change",
    );
  });
});

describe("buildEmailChangeCancelUrl", () => {
  it("builds the cancel-email-change landing URL", () => {
    expect(
      buildEmailChangeCancelUrl("https://app.runsheet.events/", "abc_123-XYZ"),
    ).toBe("https://app.runsheet.events/cancel-email-change?token=abc_123-XYZ");
  });

  it("URL-encodes the raw cancel token", () => {
    expect(
      buildEmailChangeCancelUrl("https://app.runsheet.events", "a+b/c"),
    ).toBe("https://app.runsheet.events/cancel-email-change?token=a%2Bb%2Fc");
  });
});
