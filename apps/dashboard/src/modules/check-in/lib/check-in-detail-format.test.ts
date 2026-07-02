import { describe, expect, it } from "vitest";
import { authorName, formatFieldValue } from "./check-in-detail-format";

describe("authorName", () => {
  it("joins present first and last name parts", () => {
    expect(authorName({ firstName: "Ada", lastName: "Lovelace" })).toBe(
      "Ada Lovelace",
    );
  });

  it("falls back to Team when no name exists", () => {
    expect(authorName({ firstName: " ", lastName: null })).toBe("Team");
    expect(authorName(null)).toBe("Team");
  });
});

describe("formatFieldValue", () => {
  it("formats empty, array, boolean, and primitive values", () => {
    expect(formatFieldValue(null, "Yes")).toBe("");
    expect(formatFieldValue(["VIP", "Press"], "Yes")).toBe("VIP, Press");
    expect(formatFieldValue(true, "Yes")).toBe("Yes");
    expect(formatFieldValue(false, "Yes")).toBe("");
    expect(formatFieldValue(42, "Yes")).toBe("42");
  });
});
