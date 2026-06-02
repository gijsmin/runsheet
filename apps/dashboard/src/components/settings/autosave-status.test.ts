import { describe, expect, it } from "vitest";
import { getAutosaveStatus } from "@/components/settings/autosave-status";

describe("getAutosaveStatus", () => {
  it("returns saving while the field is being saved", () => {
    expect(
      getAutosaveStatus({
        field: "name",
        savedField: "name",
        savingField: "name",
      }),
    ).toBe("saving");
  });

  it("returns saved after the field was saved", () => {
    expect(
      getAutosaveStatus({
        field: "name",
        savedField: "name",
        savingField: null,
      }),
    ).toBe("saved");
  });

  it("returns null when the field has no current save feedback", () => {
    expect(
      getAutosaveStatus({
        field: "name",
        savedField: "slug",
        savingField: null,
      }),
    ).toBeNull();
  });
});
