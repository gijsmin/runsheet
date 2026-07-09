import { describe, expect, it } from "vitest";
import {
  OPERATIONAL_EVENT_PERMISSION_KEYS,
  roleGrantsAllEvents,
} from "./operational-event-permissions";

describe("OPERATIONAL_EVENT_PERMISSION_KEYS", () => {
  it("contains every documented operational event permission key", () => {
    const documented = [
      "event.view",
      "event.update",
      "event.archive",
      "event.restore",
      "event.delete",
      "event.settings.manage",
      "event.members.manage",
      "event.templates.manage",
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
      "item.approve",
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
      "order.view",
      "order.create",
      "order.update",
      "order.delete",
      "order.send",
      "order.approve",
      "order.decline",
      "order.request_changes",
      "order.reopen",
      "order.close",
      "order.portal.manage",
      "order.activity.view",
    ];
    expect([...OPERATIONAL_EVENT_PERMISSION_KEYS].sort()).toEqual(
      [...documented].sort(),
    );
  });

  it("has no duplicate entries", () => {
    const seen = new Set<string>();
    for (const key of OPERATIONAL_EVENT_PERMISSION_KEYS) {
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});

describe("roleGrantsAllEvents", () => {
  it("returns true when any operational key is in the input list", () => {
    expect(roleGrantsAllEvents(["event.members.manage"])).toBe(true);
    expect(roleGrantsAllEvents(["workspace.view", "event.view"])).toBe(true);
    expect(roleGrantsAllEvents(["guestlist.view"])).toBe(true);
    expect(roleGrantsAllEvents(["item.view"])).toBe(true);
  });

  it("returns false when no operational key is present", () => {
    expect(roleGrantsAllEvents(["workspace.view"])).toBe(false);
    expect(roleGrantsAllEvents([])).toBe(false);
  });

  it("ignores unknown permission keys", () => {
    expect(roleGrantsAllEvents(["something.else", "unknown.key"])).toBe(false);
  });
});
