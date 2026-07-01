import { describe, expect, test } from "vitest";
import { getCompactImageMark } from "./image-mark";

describe("getCompactImageMark", () => {
  test("uses first two alphanumeric characters", () => {
    expect(getCompactImageMark("Spring Gala")).toBe("SP");
    expect(getCompactImageMark("  @42 crew")).toBe("42");
    expect(getCompactImageMark("!!!")).toBe("?");
  });
});
