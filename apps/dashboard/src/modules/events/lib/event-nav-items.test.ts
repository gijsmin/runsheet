import { describe, expect, it } from "vitest";
import {
  buildEventNavGroups,
  type EventNavEntry,
} from "@/modules/events/lib/event-nav-items";

const groupKeys = (permissions: string[]) =>
  buildEventNavGroups(permissions).map((group) => group.key);

const entryKeys = (permissions: string[], groupKey: string) =>
  buildEventNavGroups(permissions)
    .find((group) => group.key === groupKey)
    ?.entries.map((entry) => entry.key) ?? [];

const findEntry = (
  permissions: string[],
  groupKey: string,
  entryKey: string,
): EventNavEntry | undefined =>
  buildEventNavGroups(permissions)
    .find((group) => group.key === groupKey)
    ?.entries.find((entry) => entry.key === entryKey);

const settingsChildKeys = (permissions: string[]): string[] => {
  const settings = findEntry(permissions, "manage", "settings");
  return settings?.kind === "nested"
    ? settings.children.map((child) => child.key)
    : [];
};

describe("buildEventNavGroups", () => {
  it("shows the ungated placeholder sections for a bare viewer", () => {
    // Operations is fully gated (Check-in + Activity), so a bare viewer drops it.
    expect(groupKeys([])).toEqual(["primary", "resources", "manage"]);
    expect(entryKeys([], "primary")).toEqual(["overview", "attendees"]);
    expect(entryKeys([], "resources")).toEqual(["briefings", "templates"]);
    expect(entryKeys([], "operations")).toEqual([]);
    // Manage keeps Reports even without any manage permission.
    expect(entryKeys([], "manage")).toEqual(["reports"]);
  });

  it("gates Check-in by checkin.view and Activity by event.activity.view", () => {
    expect(entryKeys(["checkin.view"], "operations")).toEqual(["check-in"]);
    expect(entryKeys(["event.activity.view"], "operations")).toEqual([
      "activity",
    ]);
    expect(
      entryKeys(["checkin.view", "event.activity.view"], "operations"),
    ).toEqual(["check-in", "activity"]);
  });

  it("reveals the Settings entry with event.settings.manage", () => {
    expect(entryKeys(["event.settings.manage"], "manage")).toContain(
      "settings",
    );
  });

  it("shows General, Guestlists, Items, and Members under Settings when permissions allow", () => {
    expect(
      settingsChildKeys([
        "event.settings.manage",
        "guestlist.view",
        "item.view",
      ]),
    ).toEqual([
      "settings-general",
      "settings-guestlists",
      "settings-items",
      "settings-memberships",
    ]);
  });

  it("shows General and Members sub-pages under Settings with members.manage", () => {
    expect(settingsChildKeys(["event.members.manage"])).toEqual([
      "settings-general",
      "settings-memberships",
    ]);
  });

  it("shows Settings in read-only mode for event.view", () => {
    expect(settingsChildKeys(["event.view"])).toEqual([
      "settings-general",
      "settings-memberships",
    ]);
  });

  it("hides the Settings entry without event.view or either manage key", () => {
    expect(entryKeys([], "manage")).toEqual(["reports"]);
  });

  it("event.members.manage surfaces Settings without a standalone Members entry", () => {
    expect(entryKeys(["event.members.manage"], "manage")).toEqual([
      "reports",
      "settings",
    ]);
  });

  it("renders Attendees as a direct link without nested guestlists", () => {
    const attendees = buildEventNavGroups(["guestlist.view"])
      .find((group) => group.key === "primary")
      ?.entries.find((entry) => entry.key === "attendees");
    expect(attendees?.kind).toBe("item");
  });

  it("shows Settings when guestlists is the only visible settings child", () => {
    expect(entryKeys(["guestlist.view"], "manage")).toEqual([
      "reports",
      "settings",
    ]);
    expect(settingsChildKeys(["guestlist.view"])).toEqual([
      "settings-guestlists",
    ]);
  });

  it("shows Settings when items is the only visible settings child", () => {
    expect(entryKeys(["item.view"], "manage")).toEqual(["reports", "settings"]);
    expect(settingsChildKeys(["item.view"])).toEqual(["settings-items"]);
  });
});
