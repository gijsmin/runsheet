import { describe, expect, it } from "vitest";
import {
  formatAssignerName,
  formatInspectIssuedSuffix,
  formatStatusSubline,
} from "@/modules/attendees/lib/assigned-items-display";
import {
  type AssignedItemGroupRow,
  type AssignedItemsCapabilities,
  PRODUCTION_CAPABILITIES,
} from "@/modules/attendees/lib/assigned-items-types";

describe("formatAssignerName", () => {
  it("formats first name + last initial", () => {
    expect(formatAssignerName({ firstName: "Jules", lastName: "Renard" })).toBe(
      "Jules R.",
    );
  });

  it("falls back to the first name when there is no last name", () => {
    expect(formatAssignerName({ firstName: "Jules", lastName: null })).toBe(
      "Jules",
    );
    expect(formatAssignerName({ firstName: "Jules" })).toBe("Jules");
  });

  it("returns null when no usable name is present (never invents one)", () => {
    expect(formatAssignerName(null)).toBeNull();
    expect(formatAssignerName(undefined)).toBeNull();
    expect(
      formatAssignerName({ firstName: null, lastName: "Renard" }),
    ).toBeNull();
    expect(formatAssignerName({ firstName: "  ", lastName: "  " })).toBeNull();
  });

  it("uppercases the last initial regardless of input case", () => {
    expect(formatAssignerName({ firstName: "ada", lastName: "lovelace" })).toBe(
      "ada L.",
    );
  });
});

// Stub translator: echoes the key and interpolates {date}/{name} so the test can
// assert which subline branch ran and that params were threaded through.
const t = ((key: string, params?: Record<string, string | number>) => {
  if (!params) return key;
  return key.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ""));
}) as unknown as Parameters<typeof formatStatusSubline>[3];

const row = (assignedByName: string | null): AssignedItemGroupRow => ({
  key: "k",
  item: { id: "i", name: "Item", category: "Access" },
  eventDate: null,
  quantity: 1,
  copies: [],
  statusSummary: {
    total: 1,
    byStatus: { PENDING: 0, APPROVED: 1, DECLINED: 0, REVOKED: 0 },
    dominant: "APPROVED",
    mixed: false,
  },
  issueSummary: null,
  downloadableSummary: null,
  createdAt: "2026-06-14T10:00:00.000Z",
  updatedAt: "2026-06-14T10:00:00.000Z",
  assignedByName,
});

const capabilities: AssignedItemsCapabilities = PRODUCTION_CAPABILITIES;

describe("formatStatusSubline assigned-by branch", () => {
  it("appends the assigner name when present", () => {
    const subline = formatStatusSubline(
      row("Jules R."),
      capabilities,
      "America/New_York",
      t,
    );
    expect(subline).toBe("attendees.items.subline.assignedBy");
  });

  it("falls back to the date-only subline when no assigner name", () => {
    const subline = formatStatusSubline(
      row(null),
      capabilities,
      "America/New_York",
      t,
    );
    expect(subline).toBe("attendees.items.subline.assignedOn");
  });
});

const issuedRow = (
  quantity: number,
  issuedCount: number,
): AssignedItemGroupRow => ({
  ...row(null),
  quantity,
  statusSummary: {
    total: quantity,
    byStatus: { PENDING: 0, APPROVED: quantity, DECLINED: 0, REVOKED: 0 },
    dominant: "APPROVED",
    mixed: false,
  },
  issueSummary: {
    issuedCount,
    total: quantity,
    latest: { issuedAt: "2026-06-15T09:00:00.000Z", issuedByName: "Jules R." },
  },
});

const ISSUING_ON: AssignedItemsCapabilities = {
  ...PRODUCTION_CAPABILITIES,
  issuingEnabled: true,
};

describe("formatInspectIssuedSuffix", () => {
  it("returns the issued-of-total suffix for a multi-copy issued group", () => {
    expect(formatInspectIssuedSuffix(issuedRow(2, 2), ISSUING_ON, t)).toBe(
      "attendees.items.subline.issuedOfTotal",
    );
  });

  it("returns null for a single-copy group (it uses a dedicated Issued row)", () => {
    expect(
      formatInspectIssuedSuffix(issuedRow(1, 1), ISSUING_ON, t),
    ).toBeNull();
  });

  it("returns null when issuing is disabled or nothing is issued", () => {
    expect(
      formatInspectIssuedSuffix(issuedRow(2, 2), PRODUCTION_CAPABILITIES, t),
    ).toBeNull();
    expect(
      formatInspectIssuedSuffix(issuedRow(2, 0), ISSUING_ON, t),
    ).toBeNull();
  });
});
