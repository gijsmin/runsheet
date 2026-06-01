import { describe, expect, it } from "vitest";
import { parseFullName } from "@/modules/auth/lib/parse-full-name";

describe("parseFullName", () => {
  it("splits the first token into first name and the rest into last name", () => {
    expect(parseFullName("Ada Lovelace Byron")).toEqual({
      firstName: "Ada",
      lastName: "Lovelace Byron",
    });
  });

  it("duplicates a single name into first and last name for API compatibility", () => {
    expect(parseFullName("Prince")).toEqual({
      firstName: "Prince",
      lastName: "Prince",
    });
  });

  it("returns empty names for blank input", () => {
    expect(parseFullName("   ")).toEqual({ firstName: "", lastName: "" });
  });
});
