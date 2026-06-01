import { describe, expect, it } from "vitest";
import { emailsMatch } from "@/modules/invite/lib/email";

describe("emailsMatch", () => {
  it("compares emails case-insensitively after trimming", () => {
    expect(emailsMatch(" Ada@Example.com ", "ada@example.com")).toBe(true);
    expect(emailsMatch("ada@example.com", "grace@example.com")).toBe(false);
  });
});
