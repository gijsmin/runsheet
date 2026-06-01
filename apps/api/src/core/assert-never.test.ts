import { describe, expect, it } from "vitest";
import { assertNever } from "./assert-never";

describe("assertNever", () => {
  it("throws with context and the unexpected value", () => {
    expect(() => assertNever("mystery" as never, "unit test dispatch")).toThrow(
      'Unhandled case in unit test dispatch: "mystery"',
    );
  });
});
