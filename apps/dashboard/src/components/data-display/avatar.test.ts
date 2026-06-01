import { getAvatarInitials } from "@runsheet/ui/components/ui/avatar";
import { describe, expect, test } from "vitest";

describe("getAvatarInitials", () => {
  test("uses the first and last initials for multi-word names", () => {
    expect(getAvatarInitials("Admin User")).toBe("AU");
    expect(getAvatarInitials("International Accreditation Operations")).toBe(
      "IO",
    );
  });

  test("uses one initial for single-word names and a question mark for blank names", () => {
    expect(getAvatarInitials("Operations")).toBe("O");
    expect(getAvatarInitials("   ")).toBe("?");
  });
});
