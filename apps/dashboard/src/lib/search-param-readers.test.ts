import { describe, expect, test } from "vitest";
import {
  readCsvParam,
  readEnumParam,
  readStringParam,
} from "./search-param-readers";

describe("search param readers", () => {
  test("reads non-empty string params", () => {
    expect(readStringParam("vip")).toBe("vip");
    expect(readStringParam("")).toBeUndefined();
    expect(readStringParam(1)).toBeUndefined();
  });

  test("reads only allowed enum values", () => {
    const values = ["active", "archived"] as const;
    expect(readEnumParam("active", values)).toBe("active");
    expect(readEnumParam("draft", values)).toBeUndefined();
  });

  test("reads unique trimmed csv values", () => {
    expect(readCsvParam(" a, b, a,, c ")).toEqual(["a", "b", "c"]);
    expect(readCsvParam(null)).toEqual([]);
  });
});
