import { describe, expect, it } from "vitest";
import { formatActivityRow } from "@/modules/activity/lib/activity-format";
import type { ActivityRowForDisplay } from "@/modules/activity/lib/activity-model";

const row = (
  type: string,
  metadata: Record<string, unknown>,
): ActivityRowForDisplay => ({
  type,
  metadata,
  createdAt: "2026-06-21T10:00:00.000Z",
});

describe("assigned-item activity formatting", () => {
  it("renders an approve-intent create as a quantity-prefixed assignment", () => {
    const formatted = formatActivityRow(
      row("assigned_item.created", {
        item_name: "Weekend Ticket",
        event_date_label: "Weekend",
        status: "approved",
        quantity: 2,
      }),
    );
    expect(formatted.summary).toBe("assigned 2× Weekend Ticket · Weekend");
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("tag");
  });

  it("renders a review-first create as an addition awaiting review", () => {
    const formatted = formatActivityRow(
      row("assigned_item.created", {
        item_name: "Weekend Ticket",
        event_date_label: "Weekend",
        status: "pending",
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("added 1× Weekend Ticket · Weekend");
  });

  it("renders approved without a quantity for a single unit", () => {
    const formatted = formatActivityRow(
      row("assigned_item.approved", {
        item_name: "VIP Wristband",
        event_date_label: "Sun, Jun 21",
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("approved VIP Wristband · Sun, Jun 21");
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("check");
  });

  it("renders declined with a quantity when grouped", () => {
    const formatted = formatActivityRow(
      row("assigned_item.declined", {
        item_name: "VIP credential",
        event_date_label: "Weekend",
        quantity: 3,
      }),
    );
    expect(formatted.summary).toBe("declined 3× VIP credential · Weekend");
    expect(formatted.tone).toBe("red");
    expect(formatted.icon).toBe("x");
  });

  it("renders revoked without a date when the item is not date-scoped", () => {
    const formatted = formatActivityRow(
      row("assigned_item.revoked", {
        item_name: "Meal voucher",
        event_date_label: null,
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("revoked Meal voucher");
    expect(formatted.icon).toBe("shield-off");
  });

  it("renders restored with the pending-review suffix", () => {
    const formatted = formatActivityRow(
      row("assigned_item.restored", {
        item_name: "Weekend Parking Ticket",
        event_date_label: "Weekend",
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe(
      "restored Weekend Parking Ticket · Weekend to pending review",
    );
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("rotate");
  });

  it("renders removed with a fallback label and neutral (not destructive) tone", () => {
    const formatted = formatActivityRow(row("assigned_item.removed", {}));
    expect(formatted.summary).toBe("removed an item");
    // Unassign ≠ delete: a neutral gray tone, not the destructive red.
    expect(formatted.tone).toBe("gray");
    expect(formatted.icon).toBe("unlink");
  });

  it("renders issued without a quantity for a single unit", () => {
    const formatted = formatActivityRow(
      row("assigned_item.issued", {
        item_name: "VIP Wristband",
        event_date_label: "Sun, Jun 21",
        quantity: 1,
        issue_source: "internal",
      }),
    );
    expect(formatted.summary).toBe("issued VIP Wristband · Sun, Jun 21");
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("check");
  });

  it("renders issue-undone as a neutral 'marked as not issued' correction", () => {
    const formatted = formatActivityRow(
      row("assigned_item.issue_undone", {
        item_name: "Meal voucher",
        event_date_label: null,
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("marked Meal voucher as not issued");
    expect(formatted.tone).toBe("gray");
    expect(formatted.icon).toBe("rotate");
  });
});

describe("attendee check-in activity formatting", () => {
  const checkinRow = (
    type: string,
    metadata: Record<string, unknown>,
  ): ActivityRowForDisplay => ({
    type,
    metadata,
    summary: "CRW-42 · Lina Brandt",
    createdAt: "2026-06-21T10:00:00.000Z",
  });

  it("names the checked-in attendee with a positive tone", () => {
    const formatted = formatActivityRow(
      checkinRow("checkin.performed", {
        check_in_id: "chk-1",
        event_date_id: "ed-1",
      }),
    );
    expect(formatted.summary).toBe("checked in CRW-42 · Lina Brandt");
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("user-check");
  });

  it("renders an undone check-in as a neutral reversal", () => {
    const formatted = formatActivityRow(
      checkinRow("checkin.undone", { check_in_id: "chk-1" }),
    );
    expect(formatted.summary).toBe("undid check-in for CRW-42 · Lina Brandt");
    expect(formatted.tone).toBe("gray");
    expect(formatted.icon).toBe("rotate");
  });
});

describe("attendee remark activity formatting", () => {
  const remarkRow = (type: string): ActivityRowForDisplay => ({
    type,
    metadata: {},
    createdAt: "2026-06-21T10:00:00.000Z",
    // An event is present, but a remark belongs to the attendee in this pane —
    // its name must never leak in as the remark's subject.
    event: {
      id: "evt-1",
      name: "Northside Summer Festival",
      slug: "northside",
    },
  });

  it("names a remark as the action only, not the event", () => {
    expect(formatActivityRow(remarkRow("attendee.remark_added")).summary).toBe(
      "added a remark",
    );
    expect(
      formatActivityRow(remarkRow("attendee.remark_updated")).summary,
    ).toBe("edited a remark");
  });
});

const subjectRow = (
  type: string,
  metadata: Record<string, unknown>,
): ActivityRowForDisplay => ({
  type,
  metadata,
  summary: "Sebastián",
  createdAt: "2026-06-21T10:00:00.000Z",
});

const auditRow = (audit: Record<string, unknown>): ActivityRowForDisplay =>
  subjectRow("attendee.custom_field_value_updated", { audit });

describe("attendee custom-field audit formatting", () => {
  it("renders a value change as a from -> to transition naming the field", () => {
    const formatted = formatActivityRow(
      auditRow({
        field_label: "Dietary requirements",
        field_type: "select",
        change_kind: "changed",
        old_display_value: "Vegetarian",
        new_display_value: "Vegan",
      }),
    );
    expect(formatted.summary).toBe("updated Dietary requirements");
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Vegetarian",
      to: "Vegan",
    });
  });

  it("renders an added value as a 'set to' detail", () => {
    const formatted = formatActivityRow(
      auditRow({
        field_label: "T-shirt size",
        change_kind: "added",
        old_display_value: null,
        new_display_value: "Large",
      }),
    );
    expect(formatted.details).toContainEqual({
      kind: "text",
      label: "set to Large",
    });
  });

  it("renders a cleared value as a 'cleared' detail", () => {
    const formatted = formatActivityRow(
      auditRow({
        field_label: "T-shirt size",
        change_kind: "cleared",
        old_display_value: "Large",
        new_display_value: null,
      }),
    );
    expect(formatted.details).toContainEqual({
      kind: "text",
      label: "cleared",
    });
  });

  it("renders a multi-select change with joined labels", () => {
    const formatted = formatActivityRow(
      auditRow({
        field_label: "Access zones",
        field_type: "multi_select",
        change_kind: "changed",
        old_display_value: "VIP, Backstage",
        new_display_value: "VIP, Backstage, Catering",
      }),
    );
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "VIP, Backstage",
      to: "VIP, Backstage, Catering",
    });
  });

  it("names the field but shows no values when redacted / field-only", () => {
    const formatted = formatActivityRow(
      auditRow({
        field_label: "Medical notes",
        change_kind: "changed",
        values_redacted: true,
      }),
    );
    expect(formatted.summary).toBe("updated Medical notes");
    expect(
      formatted.details.some((detail) => detail.kind === "transition"),
    ).toBe(false);
  });

  it("falls back to a generic title for legacy rows without an audit object", () => {
    const formatted = formatActivityRow(
      subjectRow("attendee.custom_field_value_updated", {
        custom_field_id: "cf_1",
        changed: true,
      }),
    );
    expect(formatted.summary).toBe("updated a custom field");
  });
});

describe("attendee core-field (name/email) formatting", () => {
  it("renders name and email before -> after as transitions", () => {
    const formatted = formatActivityRow(
      subjectRow("attendee.updated", {
        name: {
          old_display_value: "Sam Old",
          new_display_value: "Sam New",
        },
        email: {
          old_display_value: "old@example.com",
          new_display_value: "new@example.com",
        },
      }),
    );
    expect(formatted.summary).toBe("updated attendee Sebastián");
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Name: Sam Old",
      to: "Sam New",
    });
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Email: old@example.com",
      to: "new@example.com",
    });
  });

  it("renders a cleared email as Not set", () => {
    const formatted = formatActivityRow(
      subjectRow("attendee.updated", {
        email: {
          old_display_value: "old@example.com",
          new_display_value: null,
        },
      }),
    );
    expect(formatted.details).toContainEqual({
      kind: "transition",
      from: "Email: old@example.com",
      to: "Not set",
    });
  });
});
