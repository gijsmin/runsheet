import { describe, expect, it } from "vitest";
import { getDuplicateRoleName } from "./duplicate-name-suffix";

describe("getDuplicateRoleName", () => {
  it("uses the first copy suffix when it is free", () => {
    expect(getDuplicateRoleName("Admin", ["Owner", "Admin"])).toBe(
      "Admin (copy)",
    );
  });

  it("increments the copy suffix case-insensitively", () => {
    expect(
      getDuplicateRoleName("Admin", [
        "Admin",
        "admin (copy)",
        "Admin (copy 2)",
      ]),
    ).toBe("Admin (copy 3)");
  });

  it("keeps a source name that already ends with copy and appends a new suffix", () => {
    expect(getDuplicateRoleName("Ops (copy)", ["Ops (copy)"])).toBe(
      "Ops (copy) (copy)",
    );
  });
});
