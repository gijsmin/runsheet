import { describe, expect, it } from "vitest";
import {
  applyOptimisticEmailPreference,
  buildEmailPreferenceMutationEntries,
  type EmailPreferenceRow,
  groupEmailPreferences,
  reconcileEmailPreferences,
  rollbackEmailPreference,
} from "./email-preferences-state";

const rows: EmailPreferenceRow[] = [
  {
    emailType: "system.password_changed",
    enabled: true,
    mandatory: true,
    category: "SECURITY",
  },
  {
    emailType: "system.workspace_deactivated",
    enabled: true,
    mandatory: false,
    category: "WORKSPACE",
  },
];

describe("email preference state helpers", () => {
  it("groups rows by category order", () => {
    expect(groupEmailPreferences(rows)).toEqual([
      { category: "SECURITY", rows: [rows[0]] },
      { category: "WORKSPACE", rows: [rows[1]] },
    ]);
  });

  it("applies optimistic changes only to configurable rows", () => {
    expect(
      applyOptimisticEmailPreference(
        rows,
        "system.workspace_deactivated",
        false,
      ),
    ).toEqual([rows[0], { ...rows[1], enabled: false }]);

    expect(
      applyOptimisticEmailPreference(rows, "system.password_changed", false),
    ).toEqual(rows);
  });

  it("rolls back a failed optimistic change", () => {
    const changed = applyOptimisticEmailPreference(
      rows,
      "system.workspace_deactivated",
      false,
    );

    expect(
      rollbackEmailPreference(changed, rows[1] as EmailPreferenceRow),
    ).toEqual(rows);
  });

  it("reconciles from the returned full catalog", () => {
    const returned = [{ ...(rows[1] as EmailPreferenceRow), enabled: false }];

    expect(reconcileEmailPreferences(rows, returned)).toEqual(returned);
  });

  it("excludes mandatory rows from mutation payloads", () => {
    expect(
      buildEmailPreferenceMutationEntries(rows[0] as EmailPreferenceRow, false),
    ).toEqual([]);
    expect(
      buildEmailPreferenceMutationEntries(rows[1] as EmailPreferenceRow, false),
    ).toEqual([{ emailType: "system.workspace_deactivated", enabled: false }]);
  });
});
