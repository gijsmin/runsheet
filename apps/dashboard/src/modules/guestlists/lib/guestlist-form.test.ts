import { describe, expect, it } from "vitest";
import {
  createOptionDraft,
  hasDuplicateOptionLabels,
  parseFieldDefaultValue,
  parseOptionDrafts,
  serializeOptionDrafts,
  suggestGuestlistCodePrefix,
  suggestGuestlistSlug,
  syncGuestlistCodePrefixFromName,
} from "./guestlist-form";

describe("guestlist form helpers", () => {
  it("suggests normalized slug and code prefix values capped at 3 chars", () => {
    expect(suggestGuestlistSlug("VIP Guests")).toBe("vip-guests");
    expect(suggestGuestlistCodePrefix("VIP Guests")).toBe("VIP");
  });

  it("derives the code prefix per name shape", () => {
    // Blank name → empty prefix (no premature default).
    expect(suggestGuestlistCodePrefix("")).toBe("");
    expect(suggestGuestlistCodePrefix("   ")).toBe("");
    // Single longer word → consonant skeleton.
    expect(suggestGuestlistCodePrefix("Guests")).toBe("GST");
    expect(suggestGuestlistCodePrefix("Crew")).toBe("CRW");
    expect(suggestGuestlistCodePrefix("Artist")).toBe("ART");
    expect(suggestGuestlistCodePrefix("Press")).toBe("PRS");
    // Short / acronym / multi-word → leading letters.
    expect(suggestGuestlistCodePrefix("VIP")).toBe("VIP");
    expect(suggestGuestlistCodePrefix("VIP Guests")).toBe("VIP");
  });

  it("keeps a manually edited create prefix when the guestlist name changes", () => {
    expect(
      syncGuestlistCodePrefixFromName({
        name: "VIP Guests",
        currentCodePrefix: "CST",
        codePrefixEdited: true,
      }),
    ).toBe("CST");
    expect(
      syncGuestlistCodePrefixFromName({
        name: "VIP Guests",
        currentCodePrefix: "",
        codePrefixEdited: false,
      }),
    ).toBe("VIP");
  });

  it("generates stable option values with suffixes", () => {
    const first = createOptionDraft("Dinner", []);
    const second = createOptionDraft("Dinner", [first.value]);
    expect(first.value).toBe("dinner");
    expect(second.value).toBe("dinner_2");
  });

  it("parses and serializes options without changing existing values", () => {
    const parsed = parseOptionDrafts([
      { value: "vip", label: "VIP", sortOrder: 0 },
    ]);
    const option = parsed[0];
    if (!option) throw new Error("missing option");
    parsed[0] = { ...option, label: "Very Important" };
    expect(serializeOptionDrafts(parsed)).toEqual([
      { value: "vip", label: "Very Important", sortOrder: 0 },
    ]);
  });

  it("generates hidden option values from labels when serializing new options", () => {
    expect(
      serializeOptionDrafts([
        { id: "1", label: "Backstage", value: "" },
        { id: "2", label: "Backstage", value: "" },
      ]),
    ).toEqual([
      { value: "backstage", label: "Backstage", sortOrder: 0 },
      { value: "backstage_2", label: "Backstage", sortOrder: 1 },
    ]);
  });

  it("detects duplicate option labels", () => {
    expect(
      hasDuplicateOptionLabels([
        { id: "1", label: "Backstage", value: "backstage" },
        { id: "2", label: " backstage ", value: "backstage_2" },
      ]),
    ).toBe(true);
  });

  it("parses label-based select defaults to stable option values", () => {
    expect(
      parseFieldDefaultValue("SELECT", "Backstage", [
        { id: "1", label: "Backstage", value: "backstage" },
      ]),
    ).toBe("backstage");
    expect(parseFieldDefaultValue("NUMBER", "not a number", [])).toBe(
      undefined,
    );
  });
});
