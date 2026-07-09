import { translate } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";
import { getPermissionCopy, PERMISSION_COPY_KEYS } from "./permission-copy";

const PERMISSION_KEYS = [
  "workspace.view",
  "workspace.update",
  "workspace.manage_settings",
  "workspace.members.view",
  "workspace.members.invite",
  "workspace.members.update",
  "workspace.members.remove",
  "workspace.roles.view",
  "workspace.roles.create",
  "workspace.roles.update",
  "workspace.roles.delete",
  "workspace.roles.restore",
  "workspace.roles.permissions.update",
  "workspace.permissions.view",
  "event.create",
  "event.view",
  "event.update",
  "event.archive",
  "event.restore",
  "event.delete",
  "event.settings.manage",
  "event.members.manage",
  "event.templates.manage",
  "item.assign",
  "item.approve",
  "attendee.view",
  "attendee.create",
  "attendee.update",
  "attendee.delete",
  "attendee.restore",
  "attendee.approve",
  "attendee.decline",
  "attendee.change_guestlist",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "attendee.activity.view",
  "activity.view",
  "event.activity.view",
] as const;

describe("permission copy", () => {
  it("covers every permission catalog key", () => {
    expect(Object.keys(PERMISSION_COPY_KEYS).sort()).toEqual(
      [...PERMISSION_KEYS].sort(),
    );
  });

  it("returns translated copy keys for known permissions", () => {
    expect(getPermissionCopy("workspace.view")).toEqual({
      label: "roles.permissions.catalog.workspace.view.label",
      description: "roles.permissions.catalog.workspace.view.description",
    });
  });

  it("exposes copy for the new attendee keys and item.assign", () => {
    expect(getPermissionCopy("item.assign")).toEqual({
      label: "roles.permissions.catalog.item.assign.label",
      description: "roles.permissions.catalog.item.assign.description",
    });
    expect(getPermissionCopy("attendee.change_guestlist")).toEqual({
      label: "roles.permissions.catalog.attendee.changeGuestlist.label",
      description:
        "roles.permissions.catalog.attendee.changeGuestlist.description",
    });
  });

  it("resolves every copy label and description to a real translation", () => {
    for (const copy of Object.values(PERMISSION_COPY_KEYS)) {
      expect(translate(copy.label)).not.toBe(copy.label);
      expect(translate(copy.description)).not.toBe(copy.description);
    }
  });

  it("falls back for unknown permissions", () => {
    expect(getPermissionCopy("workspace.unknown")).toBeUndefined();
  });
});

describe("permission category labels", () => {
  it("resolves a translated label for every catalog category", () => {
    const categoryKeys = [
      "roles.permissions.category.workspace",
      "roles.permissions.category.members",
      "roles.permissions.category.roles",
      "roles.permissions.category.events",
      "roles.permissions.category.guestlists",
      "roles.permissions.category.items",
      "roles.permissions.category.attendees",
      "roles.permissions.category.orders",
      "roles.permissions.category.activity",
    ] as const;
    for (const key of categoryKeys) {
      expect(translate(key)).not.toBe(key);
    }
  });
});
