import { describe, expect, it } from "vitest";
import {
  activityTypeIcon,
  activityTypeLabel,
  appendActivityPageRows,
  buildWorkspaceActivityVariables,
  formatActivityRow,
  getWorkspaceActivityActiveFilterChips,
  getWorkspaceActivityViewState,
  groupActivityByPeriod,
  removeWorkspaceActivityFilterChip,
} from "./activity-feed";

const todayRow = activity(
  "today",
  "workspace.member_invited",
  "2026-05-15T08:00:00Z",
  {
    summary: "Invited alex@example.com",
    actorLabel: "Admin User",
    metadata: { email: "alex@example.com" },
  },
);
const yesterdayRow = activity(
  "yesterday",
  "event.membership_granted",
  "2026-05-14T08:00:00Z",
  {
    summary: "Granted event access",
    eventId: "event-1",
    event: { id: "event-1", name: "Northside" },
  },
);
const earlierRow = activity(
  "earlier",
  "workspace.member_removed",
  "2026-05-10T08:00:00Z",
  {
    summary: "Removed a member",
  },
);
const rows = [todayRow, yesterdayRow, earlierRow] as const;

describe("workspace activity feed helpers", () => {
  it("groups rows into today, yesterday, and earlier buckets", () => {
    expect(
      groupActivityByPeriod(rows, new Date("2026-05-15T12:00:00")).map(
        (group) => [group.label, group.rows.map((row) => row.id)],
      ),
    ).toEqual([
      ["activity.period.today", ["today"]],
      ["activity.period.yesterday", ["yesterday"]],
      ["activity.period.earlier", ["earlier"]],
    ]);
  });

  it("formats canonical activity type labels and icons", () => {
    expect(activityTypeLabel("workspace.member_invited")).toBe(
      "Invited a member",
    );
    expect(activityTypeLabel("member_changes")).toBe("Member changes");
    expect(activityTypeIcon("event.membership_granted")).toBe("key");
    expect(formatActivityRow(rows[0]).summary).toBe("invited alex@example.com");
    expect(formatActivityRow(rows[1]).secondary).toBe("Northside");
  });

  it("labels and formats 0029 attendee + assigned-item activity types", () => {
    // Every 0029 type resolves to a meaningful label/icon (not the generic fallback).
    for (const type of [
      "attendee.created",
      "attendee.updated",
      "attendee.approved",
      "attendee.declined",
      "attendee.moved_guestlist",
      "attendee.deleted",
      "attendee.restored",
      "attendee.remark_added",
      "attendee.remark_updated",
      "attendee.related_added",
      "attendee.related_removed",
      "attendee.custom_field_value_updated",
      "assigned_item.created",
      "assigned_item.removed",
    ]) {
      expect(activityTypeLabel(type)).not.toBe("Recorded activity");
      expect(activityTypeIcon(type)).not.toBe("activity");
      expect(
        formatActivityRow(activity("x", type, "2026-05-15T08:00:00Z")).summary,
      ).not.toBe("Recorded activity");
    }

    expect(activityTypeIcon("assigned_item.created")).toBe("tag");
    expect(activityTypeIcon("attendee.related_removed")).toBe("unlink");

    const created = formatActivityRow(
      activity("a", "attendee.created", "2026-05-15T08:00:00Z", {
        summary: "CRW-42 · Lina Brandt",
      }),
    );
    expect(created.summary).toBe("added attendee CRW-42 · Lina Brandt");

    const moved = formatActivityRow(
      activity("b", "attendee.moved_guestlist", "2026-05-15T08:00:00Z", {
        summary: "Lina Brandt",
        metadata: { from_display_id: "CRW-42", to_display_id: "VIP-42" },
      }),
    );
    expect(moved.details).toContainEqual({
      kind: "transition",
      from: "CRW-42",
      to: "VIP-42",
    });

    // Free-text deltas surface the changed-field names only (no raw values).
    const updated = formatActivityRow(
      activity("c", "attendee.updated", "2026-05-15T08:00:00Z", {
        summary: "Lina Brandt",
        metadata: { name: { changed: true }, email: { changed: true } },
      }),
    );
    expect(updated.details).toContainEqual({
      kind: "text",
      label: "Name, Email",
    });
  });

  it("labels and formats 0035 check-in + item-issuing activity types", () => {
    // Every 0035 type resolves to a meaningful label/icon (not the generic fallback).
    for (const type of [
      "assigned_item.issued",
      "assigned_item.issue_undone",
      "checkin.performed",
      "checkin.undone",
    ]) {
      expect(activityTypeLabel(type)).not.toBe("Recorded activity");
      expect(activityTypeIcon(type)).not.toBe("activity");
      expect(
        formatActivityRow(
          activity("x", type, "2026-05-15T08:00:00Z", {
            summary: "CRW-42 · Lina Brandt",
          }),
        ).summary,
      ).not.toBe("Recorded activity");
    }

    const issued = formatActivityRow(
      activity("issued", "assigned_item.issued", "2026-05-15T08:00:00Z", {
        metadata: {
          item_name: "VIP Wristband",
          event_date_label: "Sun, Jun 21",
          issue_source: "internal",
        },
      }),
    );
    expect(issued.summary).toBe("issued VIP Wristband · Sun, Jun 21");

    const checkedIn = formatActivityRow(
      activity("checkin", "checkin.performed", "2026-05-15T08:00:00Z", {
        summary: "CRW-42 · Lina Brandt",
      }),
    );
    expect(checkedIn.summary).toBe("checked in CRW-42 · Lina Brandt");
  });

  it("labels and formats 0030 partner activity types", () => {
    for (const type of [
      "partner.created",
      "partner.updated",
      "partner.archived",
      "partner.restored",
      "partner_contact.created",
      "partner_contact.updated",
      "partner_contact.archived",
    ]) {
      expect(activityTypeLabel(type)).not.toBe("Recorded activity");
      expect(activityTypeIcon(type)).not.toBe("activity");
      expect(
        formatActivityRow(
          activity("partner", type, "2026-05-15T08:00:00Z", {
            summary: "Northstar Artist Agency",
          }),
        ).summary,
      ).not.toBe("Recorded activity");
    }

    const partnerUpdated = formatActivityRow(
      activity("partner-updated", "partner.updated", "2026-05-15T08:00:00Z", {
        summary: "Northstar Artist Agency",
        metadata: {
          type: { from: "AGENCY", to: "PRESS" },
          email_domain: { changed: true },
        },
      }),
    );

    expect(partnerUpdated.summary).toBe(
      "updated partner Northstar Artist Agency",
    );
    expect(partnerUpdated.details).toContainEqual({
      kind: "transition",
      from: "Type: AGENCY",
      to: "PRESS",
    });
    expect(partnerUpdated.details).toContainEqual({
      kind: "text",
      label: "Email domain",
    });

    const primaryContact = formatActivityRow(
      activity(
        "partner-contact-primary",
        "partner_contact.updated",
        "2026-05-15T08:00:00Z",
        {
          summary: "Northstar Artist Agency",
          metadata: { isPrimary: { from: false, to: true } },
        },
      ),
    );

    expect(primaryContact.summary).toBe(
      "updated contact for Northstar Artist Agency",
    );
    expect(primaryContact.details).toContainEqual({
      kind: "transition",
      from: "Primary contact: false",
      to: "true",
    });
  });

  it("renders an invited member with a combined sent · pending sub-status", () => {
    const formatted = formatActivityRow(rows[0]);
    expect(formatted.details).toContainEqual({
      kind: "text",
      label: "Email sent · pending acceptance",
      tone: "muted",
    });
    expect(
      formatted.details.filter(
        (detail) =>
          detail.kind === "text" &&
          (detail.label === "Email sent" ||
            detail.label === "Pending acceptance"),
      ),
    ).toHaveLength(0);
  });

  it("formats activity metadata into row detail summaries", () => {
    const row = activity(
      "role-change",
      "workspace.member_role_changed",
      "2026-05-15T09:00:00Z",
      {
        actorLabel: "Marc de Vries",
        targetId: "member-1",
        metadata: { role_id: { from: "role-1", to: "role-2" } },
      },
    );

    const formatted = formatActivityRow(row, {
      members: [{ id: "member-1", label: "Sofia Hansen" }],
      roles: [
        { id: "role-1", name: "Viewer" },
        { id: "role-2", name: "Event Manager" },
      ],
    });

    expect(formatted.summary).toBe("changed Sofia Hansen's role");
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Viewer",
      to: "Event Manager",
    });
  });

  it("renders a workspace.updated row with a single-field transition", () => {
    const formatted = formatActivityRow(
      activity("ws-updated-1", "workspace.updated", "2026-05-15T09:00:00Z", {
        summary: "Acme",
        actorLabel: "Arie Kanarie",
        metadata: { name: { from: "Old Acme", to: "Acme" } },
      }),
    );

    expect(formatted.title).toEqual({
      prefix: "changed workspace",
      subject: "Name",
    });
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Old Acme",
      to: "Acme",
    });
  });

  it("labels workspace preference activity metadata from snake_case keys", () => {
    const formatted = formatActivityRow(
      activity("ws-updated-time", "workspace.updated", "2026-05-15T09:00:00Z", {
        summary: "Acme",
        actorLabel: "Arie Kanarie",
        metadata: {
          default_timezone: { from: "UTC", to: "Europe/Amsterdam" },
          default_locale: { from: "en-US", to: "nl-NL" },
          start_of_week: { from: "sunday", to: "monday" },
        },
      }),
    );

    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Default timezone: UTC",
      to: "Europe/Amsterdam",
    });
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Default locale: en-US",
      to: "nl-NL",
    });
    expect(formatted.details).toContainEqual({
      kind: "text",
      label: "+1 more",
      tone: "muted",
    });
  });

  it("labels a direct start-of-week workspace preference change", () => {
    const formatted = formatActivityRow(
      activity("ws-updated-week", "workspace.updated", "2026-05-15T09:00:00Z", {
        summary: "Acme",
        actorLabel: "Arie Kanarie",
        metadata: {
          start_of_week: { from: "sunday", to: "monday" },
        },
      }),
    );

    expect(formatted.title).toEqual({
      prefix: "changed workspace",
      subject: "Start of week",
    });
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "sunday",
      to: "monday",
    });
  });

  it("renders workspace preference activity when values are set from null", () => {
    const formatted = formatActivityRow(
      activity(
        "ws-updated-null-from",
        "workspace.updated",
        "2026-05-15T09:00:00Z",
        {
          summary: "Acme",
          actorLabel: "Arie Kanarie",
          metadata: {
            default_timezone: { from: null, to: "Europe/Amsterdam" },
          },
        },
      ),
    );

    expect(formatted.title).toEqual({
      prefix: "changed workspace",
      subject: "Default timezone",
    });
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Not set",
      to: "Europe/Amsterdam",
    });
  });

  it("renders workspace preference activity when values are cleared to null", () => {
    const formatted = formatActivityRow(
      activity(
        "ws-updated-null-to",
        "workspace.updated",
        "2026-05-15T09:00:00Z",
        {
          summary: "Acme",
          actorLabel: "Arie Kanarie",
          metadata: {
            default_locale: { from: "nl-NL", to: null },
          },
        },
      ),
    );

    expect(formatted.title).toEqual({
      prefix: "changed workspace",
      subject: "Default locale",
    });
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "nl-NL",
      to: "Not set",
    });
  });

  it("caps multi-field workspace.updated transitions and shows +N more", () => {
    const formatted = formatActivityRow(
      activity("ws-updated-2", "workspace.updated", "2026-05-15T09:00:00Z", {
        summary: "Acme",
        actorLabel: "Arie Kanarie",
        metadata: {
          name: { from: "Old", to: "Acme" },
          slug: { from: "old", to: "acme" },
          default_timezone: { from: "UTC", to: "Europe/Amsterdam" },
        },
      }),
    );

    expect(formatted.title).toEqual({
      prefix: "updated workspace",
      subject: "Acme",
    });
    expect(
      formatted.details.filter((detail) => detail.kind === "transition"),
    ).toHaveLength(2);
    expect(formatted.details).toContainEqual({
      kind: "text",
      label: "+1 more",
      tone: "muted",
    });
  });

  it("renders role.permissions_changed with green added and red removed pills", () => {
    const formatted = formatActivityRow(
      activity("perms", "role.permissions_changed", "2026-05-15T09:00:00Z", {
        summary: "Event Manager",
        actorLabel: "Ellen Maas",
        metadata: {
          added: ["attendees.export"],
          removed: ["billing.read"],
        },
      }),
    );

    expect(formatted.summary).toBe("updated permissions for Event Manager");
    expect(formatted.details).toContainEqual({
      kind: "permission",
      label: "attendees.export",
      tone: "added",
    });
    expect(formatted.details).toContainEqual({
      kind: "permission",
      label: "billing.read",
      tone: "removed",
    });
  });

  it("emits per-field transitions for role.updated instead of a flat list", () => {
    const formatted = formatActivityRow(
      activity("role-updated", "role.updated", "2026-05-15T09:00:00Z", {
        summary: "Event Manager",
        actorLabel: "Ellen Maas",
        metadata: {
          name: { from: "Manager", to: "Event Manager" },
          description: { from: "Old copy", to: "Runs on-site ops" },
        },
      }),
    );

    expect(
      formatted.details.filter((detail) => detail.kind === "transition"),
    ).toHaveLength(2);
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Name: Manager",
      to: "Event Manager",
    });
  });

  it("formats removed member and revoked invitation targets from historical lookups", () => {
    const removedMember = formatActivityRow(
      activity("removed", "workspace.member_removed", "2026-05-15T10:00:00Z", {
        actorLabel: "Arie Kanarie",
        targetId: "member-1",
      }),
      {
        members: [{ id: "member-1", label: "Sofia Hansen" }],
      },
    );
    const revokedInvitation = formatActivityRow(
      activity(
        "revoked",
        "workspace.invitation_revoked",
        "2026-05-15T10:00:00Z",
        {
          actorLabel: "Arie Kanarie",
          targetId: "invitation-1",
          metadata: { reason: "superseded_by_resend" },
        },
      ),
      {
        invitations: [
          {
            id: "invitation-1",
            email: "invitee-pending@runsheet.events",
            role: { id: "role-1", name: "Check-in Staff" },
          },
        ],
      },
    );

    expect(removedMember.summary).toBe(
      "removed Sofia Hansen from the workspace",
    );
    expect(revokedInvitation.summary).toBe(
      "revoked invitation for invitee-pending@runsheet.events",
    );
    expect(revokedInvitation.details).toContainEqual({
      kind: "text",
      label: "Replaced by a new invitation",
      tone: "muted",
    });
  });

  it("dedupes appended pagination rows and preserves order", () => {
    expect(
      appendActivityPageRows([rows[0], rows[1]], [rows[1], rows[2]]).map(
        (row) => row.id,
      ),
    ).toEqual(["today", "yesterday", "earlier"]);
  });

  it("builds GraphQL variables from filter state", () => {
    expect(
      buildWorkspaceActivityVariables({
        workspaceId: "workspace-1",
        first: 25,
        after: "cursor",
        filters: {
          actorUserIds: ["user-1"],
          types: ["member_changes"],
          sinceDate: "2026-05-01",
          untilDate: "2026-05-31",
          includeEventScoped: false,
        },
      }),
    ).toEqual({
      workspaceId: "workspace-1",
      first: 25,
      after: "cursor",
      filter: {
        actorUserIds: ["user-1"],
        types: [
          "workspace.member_invited",
          "workspace.invitation_revoked",
          "workspace.member_joined",
          "workspace.member_role_changed",
          "workspace.member_removed",
          "workspace.member_left",
          "workspace.ownership_transferred",
          "event.membership_granted",
          "event.membership_revoked",
        ],
        since: "2026-05-01T00:00:00.000Z",
        until: "2026-06-01T00:00:00.000Z",
      },
    });
  });

  it("keeps active chips available while mobile filters are open", () => {
    const filters = {
      actorUserIds: ["user-1"],
      types: ["member_changes"],
      sinceDate: "",
      untilDate: "",
      includeEventScoped: false,
    };
    const chips = getWorkspaceActivityActiveFilterChips(filters, {
      actors: [{ id: "user-1", label: "Alex Carter" }],
    });

    expect(chips.map((chip) => chip.label)).toEqual([
      "Type: Member changes",
      "Actor: Alex Carter",
    ]);
    expect(
      getWorkspaceActivityViewState({ filters, mobileFiltersOpen: true })
        .activeChipsVisible,
    ).toBe(true);
  });

  it("removes the selected active filter chip without changing other filters", () => {
    const filters = {
      actorUserIds: ["user-1", "user-2"],
      types: ["member_changes"],
      sinceDate: "2026-05-01",
      untilDate: "2026-05-31",
      includeEventScoped: true,
    };

    expect(
      removeWorkspaceActivityFilterChip(filters, {
        id: "actor:user-1",
        kind: "actor",
        value: "user-1",
        label: "Actor: Alex Carter",
      }),
    ).toEqual({
      ...filters,
      actorUserIds: ["user-2"],
    });
    expect(
      removeWorkspaceActivityFilterChip(filters, {
        id: "events",
        kind: "events",
        value: "1",
        label: "Events: Included",
      }),
    ).toEqual({
      ...filters,
      includeEventScoped: false,
    });
  });

  it("classifies empty and error states", () => {
    expect(
      getWorkspaceActivityViewState({
        filters: {
          actorUserIds: [],
          types: ["member_changes"],
          sinceDate: "",
          untilDate: "",
          includeEventScoped: false,
        },
        rows: [],
        fetching: false,
        error: null,
      }).state,
    ).toBe("empty-filtered");
    expect(
      getWorkspaceActivityViewState({
        filters: {
          actorUserIds: [],
          types: [],
          sinceDate: "",
          untilDate: "",
          includeEventScoped: false,
        },
        rows,
        fetching: false,
        error: new Error("Failed"),
      }).state,
    ).toBe("error");
  });
});

function activity(
  id: string,
  type: string,
  createdAt: string,
  overrides: Record<string, unknown> = {},
) {
  return {
    id,
    type,
    createdAt,
    ...overrides,
  };
}
