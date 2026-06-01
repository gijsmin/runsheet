import { describe, expect, it } from "vitest";
import { getEmailVerificationFirstName } from "./email-verification";

describe("getEmailVerificationFirstName", () => {
  it("uses a generic fallback instead of deriving a name from the email address", () => {
    expect(
      getEmailVerificationFirstName({
        firstName: null,
        lastName: null,
        email: "very.personal@example.com",
      }),
    ).toBe("there");
  });
});
