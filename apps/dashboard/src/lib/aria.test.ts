import { describe, expect, it } from "vitest";
import { composeDescribedBy } from "@/lib/aria";

describe("composeDescribedBy", () => {
  it("returns undefined when every id is falsy", () => {
    expect(composeDescribedBy([])).toBeUndefined();
    expect(composeDescribedBy(["", null, undefined, false])).toBeUndefined();
  });

  it("joins truthy ids with a space, skipping falsy entries", () => {
    expect(composeDescribedBy(["only-id"])).toBe("only-id");
    expect(
      composeDescribedBy(["helper-1", null, "status-1", false, undefined, ""]),
    ).toBe("helper-1 status-1");
  });
});
