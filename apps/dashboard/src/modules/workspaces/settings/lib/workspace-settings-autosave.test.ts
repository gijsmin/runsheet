import { describe, expect, it } from "vitest";
import {
  getWorkspaceSettingsAutosaveDecision,
  shouldOpenWorkspaceSlugChangeDialog,
} from "@/modules/workspaces/settings/lib/workspace-settings-autosave";

describe("getWorkspaceSettingsAutosaveDecision", () => {
  it("does not autosave when the trimmed name equals the saved value", () => {
    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "  Runsheet HQ  ",
        field: "name",
        savedValue: "Runsheet HQ",
      }),
    ).toEqual({
      field: "name",
      kind: "noop",
      value: "Runsheet HQ",
    });
  });

  it("does not autosave when the trimmed slug equals the saved value", () => {
    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "hq ",
        field: "slug",
        savedValue: "hq",
      }),
    ).toEqual({
      field: "slug",
      kind: "noop",
      value: "hq",
    });
  });

  it("returns a single-field name payload for a valid changed name", () => {
    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "Brightline Events",
        field: "name",
        savedValue: "Runsheet HQ",
      }),
    ).toEqual({
      field: "name",
      input: { name: "Brightline Events" },
      kind: "save",
      value: "Brightline Events",
    });
  });

  it("returns a single-field slug payload for a valid changed slug", () => {
    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "brightline-events",
        field: "slug",
        savedValue: "runsheet-hq",
      }),
    ).toEqual({
      field: "slug",
      input: { slug: "brightline-events" },
      kind: "save",
      value: "brightline-events",
    });
  });

  it("returns field error keys for invalid values", () => {
    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "",
        field: "name",
        savedValue: "Runsheet HQ",
      }),
    ).toMatchObject({
      field: "name",
      kind: "invalid",
      messageKey: "workspaceSettings.errors.nameInvalid",
    });

    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "Runsheet HQ",
        field: "slug",
        savedValue: "runsheet-hq",
      }),
    ).toMatchObject({
      field: "slug",
      kind: "invalid",
      messageKey: "workspaceSettings.errors.slugInvalid",
    });
  });

  it("returns a reserved-slug field error before autosave confirmation", () => {
    expect(
      getWorkspaceSettingsAutosaveDecision({
        draftValue: "api",
        field: "slug",
        savedValue: "runsheet-hq",
      }),
    ).toMatchObject({
      field: "slug",
      kind: "invalid",
      messageKey: "workspaceSettings.errors.slugReserved",
    });
  });
});

describe("shouldOpenWorkspaceSlugChangeDialog", () => {
  it("only opens for valid changed slugs", () => {
    expect(
      shouldOpenWorkspaceSlugChangeDialog({
        draftSlug: "brightline-events",
        savedSlug: "runsheet-hq",
      }),
    ).toBe(true);

    expect(
      shouldOpenWorkspaceSlugChangeDialog({
        draftSlug: " runsheet-hq ",
        savedSlug: "runsheet-hq",
      }),
    ).toBe(false);

    expect(
      shouldOpenWorkspaceSlugChangeDialog({
        draftSlug: "Runsheet HQ",
        savedSlug: "runsheet-hq",
      }),
    ).toBe(false);
  });
});
