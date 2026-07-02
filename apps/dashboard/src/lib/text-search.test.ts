import { describe, expect, it } from "vitest";
import { matchesTextSearch } from "@/lib/text-search";

describe("matchesTextSearch", () => {
  it("matches trimmed case-insensitive text across nullable values", () => {
    expect(matchesTextSearch(["Alpha", null, "Beta"], " alp ")).toBe(true);
    expect(matchesTextSearch([undefined, "Beta"], "ALP")).toBe(false);
    expect(matchesTextSearch([undefined], " ")).toBe(true);
  });
});
