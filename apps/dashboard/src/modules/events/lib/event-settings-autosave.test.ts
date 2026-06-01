import { describe, expect, it } from "vitest";
import {
  getEventSettingsAutosaveDecision,
  getEventSettingsPostSaveAction,
  getEventSettingsSaveStatus,
} from "@/modules/events/lib/event-settings-autosave";

describe("getEventSettingsAutosaveDecision", () => {
  it("treats an unchanged trimmed value as a noop", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "  Summer Fest  ",
        field: "name",
        savedValue: "Summer Fest",
      }),
    ).toEqual({ field: "name", kind: "noop", value: "Summer Fest" });
  });

  it("saves a valid changed name", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "New Name",
        field: "name",
        savedValue: "Old Name",
      }),
    ).toEqual({
      field: "name",
      kind: "save",
      value: "New Name",
      input: { name: "New Name" },
    });
  });

  it("rejects an invalid name", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "",
        field: "name",
        savedValue: "Old Name",
      }),
    ).toMatchObject({
      field: "name",
      kind: "invalid",
      messageKey: "events.settings.general.errors.nameInvalid",
    });
  });

  it("saves a valid changed slug", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "summer-fest-2026",
        field: "slug",
        savedValue: "summer-fest",
      }),
    ).toEqual({
      field: "slug",
      kind: "save",
      value: "summer-fest-2026",
      input: { slug: "summer-fest-2026" },
    });
  });

  it("rejects an invalid (uppercase) slug", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "Summer Fest",
        field: "slug",
        savedValue: "summer-fest",
      }),
    ).toMatchObject({
      field: "slug",
      kind: "invalid",
      messageKey: "events.settings.general.errors.slugInvalid",
    });
  });

  it("rejects a reserved slug", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "new",
        field: "slug",
        savedValue: "summer-fest",
      }),
    ).toMatchObject({
      field: "slug",
      kind: "invalid",
      messageKey: "events.settings.general.errors.slugReserved",
    });
  });

  it("saves a valid changed timezone", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "America/New_York",
        field: "timezone",
        savedValue: "Europe/Amsterdam",
      }),
    ).toEqual({
      field: "timezone",
      kind: "save",
      value: "America/New_York",
      input: { timezone: "America/New_York" },
    });
  });

  it("saves a changed description and trims whitespace", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "  New internal notes  ",
        field: "description",
        savedValue: "Old notes",
      }),
    ).toEqual({
      field: "description",
      kind: "save",
      value: "New internal notes",
      input: { description: "New internal notes" },
    });
  });

  it("treats empty description as null at the patch boundary", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "   ",
        field: "description",
        savedValue: "Old notes",
      }),
    ).toEqual({
      field: "description",
      kind: "save",
      value: "",
      input: { description: null },
    });
  });

  it("noops a description that trims to the saved value", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "  Notes  ",
        field: "description",
        savedValue: "Notes",
      }),
    ).toMatchObject({
      field: "description",
      kind: "noop",
    });
  });

  it("rejects a description longer than the limit", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "x".repeat(2001),
        field: "description",
        savedValue: "Notes",
      }),
    ).toMatchObject({
      field: "description",
      kind: "invalid",
      messageKey: "events.settings.general.errors.descriptionInvalid",
    });
  });

  it("saves a changed location and trims whitespace", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "  Amsterdam  ",
        field: "location",
        savedValue: "Rotterdam",
      }),
    ).toEqual({
      field: "location",
      kind: "save",
      value: "Amsterdam",
      input: { location: "Amsterdam" },
    });
  });

  it("treats empty location as null at the patch boundary", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "",
        field: "location",
        savedValue: "Rotterdam",
      }),
    ).toEqual({
      field: "location",
      kind: "save",
      value: "",
      input: { location: null },
    });
  });

  it("rejects a location longer than the limit", () => {
    expect(
      getEventSettingsAutosaveDecision({
        draftValue: "x".repeat(256),
        field: "location",
        savedValue: "Rotterdam",
      }),
    ).toMatchObject({
      field: "location",
      kind: "invalid",
      messageKey: "events.settings.general.errors.locationInvalid",
    });
  });
});

describe("getEventSettingsPostSaveAction", () => {
  it("refreshes the route shell after a name change", () => {
    expect(
      getEventSettingsPostSaveAction({
        field: "name",
        resultSlug: "summer-fest",
        savedSlug: "summer-fest",
      }),
    ).toEqual({ kind: "refresh-shell" });
  });

  it("navigates when the saved slug changes", () => {
    expect(
      getEventSettingsPostSaveAction({
        field: "slug",
        resultSlug: "summer-fest-2026",
        savedSlug: "summer-fest",
      }),
    ).toEqual({ kind: "navigate-to-slug", slug: "summer-fest-2026" });
  });

  it("does not refresh the shell for non-shell fields", () => {
    expect(
      getEventSettingsPostSaveAction({
        field: "timezone",
        resultSlug: "summer-fest",
        savedSlug: "summer-fest",
      }),
    ).toEqual({ kind: "none" });
  });
});

describe("getEventSettingsSaveStatus", () => {
  it("prefers saving over saved and otherwise returns null", () => {
    expect(
      getEventSettingsSaveStatus({
        field: "name",
        savedField: "name",
        savingField: "name",
      }),
    ).toBe("saving");
    expect(
      getEventSettingsSaveStatus({
        field: "slug",
        savedField: "slug",
        savingField: null,
      }),
    ).toBe("saved");
    expect(
      getEventSettingsSaveStatus({
        field: "timezone",
        savedField: "slug",
        savingField: null,
      }),
    ).toBeNull();
  });
});
