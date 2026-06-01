import { eventSlugSchema, isReservedEventSlug } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  eventSlugCandidates,
  eventSlugForAttempt,
  toSlugBase,
} from "@/modules/events/event/slug";

describe("toSlugBase", () => {
  it("strips diacritics, lowercases, and collapses separators", () => {
    expect(toSlugBase("Café Crew!!")).toBe("cafe-crew");
  });

  it("trims leading and trailing separator runs", () => {
    expect(toSlugBase("  --Hello, World--  ")).toBe("hello-world");
  });

  it("returns the shared non-empty fallback base for empty input", () => {
    const fallback = toSlugBase("");
    expect(fallback.length).toBeGreaterThan(0);
  });

  it("returns the shared fallback base for an all-non-alphanumeric input", () => {
    expect(toSlugBase("🎉🎊")).toBe(toSlugBase(""));
    expect(toSlugBase("!!! ??? ...")).toBe(toSlugBase(""));
    expect(toSlugBase("🎉🎊").length).toBeGreaterThan(0);
  });
});

describe("eventSlugForAttempt", () => {
  it("uses the base verbatim for attempt 0", () => {
    expect(eventSlugForAttempt("summer-fest", 0)).toBe("summer-fest");
  });

  it("appends a 1-indexed -N suffix for later attempts", () => {
    expect(eventSlugForAttempt("summer-fest", 1)).toBe("summer-fest-2");
    expect(eventSlugForAttempt("summer-fest", 2)).toBe("summer-fest-3");
  });

  it("caps the result at 60 chars including the -N suffix", () => {
    const longBase = "a".repeat(70);
    const candidate = eventSlugForAttempt(longBase, 1);
    expect(candidate).toHaveLength(60);
    expect(candidate.endsWith("-2")).toBe(true);
  });

  it("caps at 60 chars for multi-digit suffixes", () => {
    const longBase = "b".repeat(70);
    const candidate = eventSlugForAttempt(longBase, 10);
    expect(candidate).toHaveLength(60);
    expect(candidate.endsWith("-11")).toBe(true);
  });
});

describe("isReservedEventSlug", () => {
  it("treats `new` as reserved", () => {
    expect(isReservedEventSlug("new")).toBe(true);
  });

  it("is case-insensitive and trims", () => {
    expect(isReservedEventSlug("  NEW  ")).toBe(true);
  });

  it("does not reserve ordinary slugs", () => {
    expect(isReservedEventSlug("summer-fest")).toBe(false);
  });
});

describe("eventSlugCandidates", () => {
  it("returns the base first, then -N attempts", () => {
    expect(eventSlugCandidates("Summer Fest", 3)).toEqual([
      "summer-fest",
      "summer-fest-2",
      "summer-fest-3",
    ]);
  });

  it("skips a generated candidate that collides with a reserved value", () => {
    const candidates = eventSlugCandidates("New", 3);
    expect(candidates).toEqual(["new-2", "new-3"]);
  });

  it("never yields a reserved candidate", () => {
    const candidates = eventSlugCandidates("New", 5);
    expect(candidates.every((slug) => !isReservedEventSlug(slug))).toBe(true);
  });

  it("falls back to the shared base for empty-normalized input", () => {
    const fallback = toSlugBase("");
    expect(eventSlugCandidates("🎉🎊", 3)).toEqual([
      fallback,
      `${fallback}-2`,
      `${fallback}-3`,
    ]);
  });
});

describe("eventSlugSchema", () => {
  it("accepts a valid lowercase hyphenated slug", () => {
    expect(eventSlugSchema.parse("summer-fest")).toBe("summer-fest");
  });

  it("trims surrounding whitespace before validating", () => {
    expect(eventSlugSchema.parse("  summer-fest  ")).toBe("summer-fest");
  });

  it("rejects an empty string", () => {
    expect(eventSlugSchema.safeParse("").success).toBe(false);
  });

  it("rejects a whitespace-only string", () => {
    expect(eventSlugSchema.safeParse("   ").success).toBe(false);
  });

  it("rejects uppercase, spaces, and leading/trailing hyphens", () => {
    expect(eventSlugSchema.safeParse("Summer Fest").success).toBe(false);
    expect(eventSlugSchema.safeParse("UPPER").success).toBe(false);
    expect(eventSlugSchema.safeParse("-leading").success).toBe(false);
    expect(eventSlugSchema.safeParse("trailing-").success).toBe(false);
  });

  it("rejects a slug longer than 60 characters", () => {
    expect(eventSlugSchema.safeParse("a".repeat(61)).success).toBe(false);
  });
});
