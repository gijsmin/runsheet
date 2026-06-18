import { describe, expect, it } from "vitest";
import {
  activityTypeIcon,
  activityTypeLabel,
} from "@/modules/activity/lib/activity-type-display";

describe("activity type display", () => {
  it("labels self-leave and ownership-transfer activity types", () => {
    expect(activityTypeLabel("workspace.member_left")).toBe(
      "Left the workspace",
    );
    expect(activityTypeIcon("workspace.member_left")).toBe("user-minus");
    expect(activityTypeLabel("workspace.ownership_transferred")).toBe(
      "Transferred workspace ownership",
    );
    expect(activityTypeIcon("workspace.ownership_transferred")).toBe("shield");
  });

  it("labels and icons 0029 attendee + assigned-item activity types", () => {
    expect(activityTypeLabel("attendee.created")).toBe("Added an attendee");
    expect(activityTypeIcon("attendee.created")).toBe("user-plus");
    expect(activityTypeLabel("attendee.approved")).toBe("Approved an attendee");
    expect(activityTypeIcon("attendee.approved")).toBe("user-check");
    expect(activityTypeLabel("attendee.related_added")).toBe(
      "Linked a related attendee",
    );
    expect(activityTypeIcon("attendee.related_added")).toBe("link");
    expect(activityTypeLabel("assigned_item.created")).toBe("Assigned an item");
    expect(activityTypeIcon("assigned_item.created")).toBe("tag");
    expect(activityTypeLabel("assigned_item.removed")).toBe(
      "Removed an assigned item",
    );
    // Unassigning is a soft-delete (Archive over Delete), not destruction — a
    // neutral "unlink" glyph, never the destructive trash can.
    expect(activityTypeIcon("assigned_item.removed")).toBe("unlink");
  });

  it("labels and icons 0035 check-in + item-issuing activity types", () => {
    expect(activityTypeLabel("assigned_item.issued")).toBe("Issued an item");
    expect(activityTypeIcon("assigned_item.issued")).toBe("check");
    expect(activityTypeLabel("assigned_item.issue_undone")).toBe(
      "Marked an item not issued",
    );
    expect(activityTypeIcon("assigned_item.issue_undone")).toBe("rotate");
    expect(activityTypeLabel("checkin.performed")).toBe(
      "Checked in an attendee",
    );
    expect(activityTypeIcon("checkin.performed")).toBe("user-check");
    expect(activityTypeLabel("checkin.undone")).toBe("Undid a check-in");
    expect(activityTypeIcon("checkin.undone")).toBe("rotate");
  });

  it("labels and icons 0030 partner activity types", () => {
    expect(activityTypeLabel("partner.created")).toBe("Created a partner");
    expect(activityTypeIcon("partner.created")).toBe("user-plus");
    expect(activityTypeLabel("partner.updated")).toBe("Updated a partner");
    expect(activityTypeIcon("partner.updated")).toBe("pencil");
    expect(activityTypeLabel("partner.archived")).toBe("Archived a partner");
    expect(activityTypeIcon("partner.archived")).toBe("trash");
    expect(activityTypeLabel("partner.restored")).toBe("Restored a partner");
    expect(activityTypeIcon("partner.restored")).toBe("rotate");
    expect(activityTypeLabel("partner_contact.created")).toBe(
      "Added a partner contact",
    );
    expect(activityTypeIcon("partner_contact.created")).toBe("user-plus");
    expect(activityTypeLabel("partner_contact.updated")).toBe(
      "Updated a partner contact",
    );
    expect(activityTypeIcon("partner_contact.updated")).toBe("pencil");
    expect(activityTypeLabel("partner_contact.archived")).toBe(
      "Archived a partner contact",
    );
    expect(activityTypeIcon("partner_contact.archived")).toBe("user-minus");
  });
});
