import { describe, expect, it } from "vitest";
import { composeDescribedBy } from "@/lib/aria";

describe("composeDescribedBy", () => {
  it("returns undefined when every id is falsy", () => {
    expect(composeDescribedBy([])).toBeUndefined();
    expect(composeDescribedBy([null, undefined, false])).toBeUndefined();
    expect(composeDescribedBy(["", null])).toBeUndefined();
  });

  it("joins truthy ids with a single space", () => {
    expect(composeDescribedBy(["helper-1", "status-1"])).toBe(
      "helper-1 status-1",
    );
  });

  it("filters out false / null / undefined / empty entries", () => {
    expect(
      composeDescribedBy(["helper-1", null, "status-1", false, undefined, ""]),
    ).toBe("helper-1 status-1");
  });

  it("returns the single id unchanged when only one is provided", () => {
    expect(composeDescribedBy(["only-id"])).toBe("only-id");
  });
});
