import { describe, expect, it } from "vitest";
import { filterPermissionsForRoleScope } from "./scope-aware-key-filter";

const catalog = [
  { key: "workspace.view", category: "workspace" },
  { key: "workspace.members.update", category: "members" },
  { key: "workspace.roles.create", category: "roles" },
  { key: "event.create", category: "events" },
  { key: "event.view", category: "events" },
  { key: "event.activity.view", category: "activity" },
  { key: "guestlist.view", category: "guestlists" },
  { key: "guestlist.create", category: "guestlists" },
  { key: "guestlist.update", category: "guestlists" },
  { key: "guestlist.archive", category: "guestlists" },
  { key: "guestlist.restore", category: "guestlists" },
  { key: "guestlist.reorder", category: "guestlists" },
  { key: "guestlist.custom_fields.view", category: "guestlists" },
  { key: "guestlist.custom_fields.manage", category: "guestlists" },
  { key: "item.view", category: "items" },
  { key: "item.create", category: "items" },
  { key: "item.update", category: "items" },
  { key: "item.archive", category: "items" },
  { key: "item.restore", category: "items" },
  { key: "item.reorder", category: "items" },
  { key: "item.assign", category: "items" },
  { key: "item.issue", category: "items" },
  { key: "checkin.view", category: "checkin" },
  { key: "checkin.perform", category: "checkin" },
  { key: "checkin.undo", category: "checkin" },
  { key: "attendee.view", category: "attendees" },
  { key: "attendee.create", category: "attendees" },
  { key: "attendee.update", category: "attendees" },
  { key: "attendee.delete", category: "attendees" },
  { key: "attendee.restore", category: "attendees" },
  { key: "attendee.approve", category: "attendees" },
  { key: "attendee.decline", category: "attendees" },
  { key: "attendee.change_guestlist", category: "attendees" },
  { key: "attendee.remarks.view", category: "attendees" },
  { key: "attendee.remarks.manage", category: "attendees" },
  { key: "attendee.related.view", category: "attendees" },
  { key: "attendee.related.manage", category: "attendees" },
  { key: "attendee.activity.view", category: "attendees" },
] as const;

describe("filterPermissionsForRoleScope", () => {
  it("allows every catalog key for workspace-scope roles", () => {
    expect(filterPermissionsForRoleScope(catalog, "WORKSPACE")).toEqual(
      catalog,
    );
  });

  it("hides workspace administration, member, role, and event.create keys for event-scope roles", () => {
    expect(
      filterPermissionsForRoleScope(catalog, "EVENT").map(
        (permission) => permission.key,
      ),
    ).toEqual([
      "event.view",
      "event.activity.view",
      "guestlist.view",
      "guestlist.create",
      "guestlist.update",
      "guestlist.archive",
      "guestlist.restore",
      "guestlist.reorder",
      "guestlist.custom_fields.view",
      "guestlist.custom_fields.manage",
      "item.view",
      "item.create",
      "item.update",
      "item.archive",
      "item.restore",
      "item.reorder",
      "item.assign",
      "item.issue",
      "checkin.view",
      "checkin.perform",
      "checkin.undo",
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
    ]);
  });

  it("exposes item.assign and every attendee key for event-scope roles", () => {
    const eventKeys = new Set<string>(
      filterPermissionsForRoleScope(catalog, "EVENT").map(
        (permission) => permission.key,
      ),
    );
    for (const key of [
      "item.assign",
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
    ]) {
      expect(eventKeys.has(key)).toBe(true);
    }
  });

  it("exposes the 0035 check-in and item-issuing keys for event-scope roles", () => {
    const eventKeys = new Set<string>(
      filterPermissionsForRoleScope(catalog, "EVENT").map(
        (permission) => permission.key,
      ),
    );
    for (const key of [
      "item.issue",
      "checkin.view",
      "checkin.perform",
      "checkin.undo",
    ]) {
      expect(eventKeys.has(key)).toBe(true);
    }
  });

  it("exposes every guestlist key for event-scope roles", () => {
    const eventKeys = new Set<string>(
      filterPermissionsForRoleScope(catalog, "EVENT").map(
        (permission) => permission.key,
      ),
    );
    for (const key of [
      "guestlist.view",
      "guestlist.create",
      "guestlist.update",
      "guestlist.archive",
      "guestlist.restore",
      "guestlist.reorder",
      "guestlist.custom_fields.view",
      "guestlist.custom_fields.manage",
    ]) {
      expect(eventKeys.has(key)).toBe(true);
    }
  });
});
