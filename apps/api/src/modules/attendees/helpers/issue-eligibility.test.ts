import { describe, expect, it } from "vitest";
import {
  isIssuable,
  isIssueUndoable,
  orderByCreatedAtThenId,
  selectIssuableOrdered,
} from "./issue-eligibility";

describe("isIssuable", () => {
  it("is true only for an approved, unissued, non-deleted row", () => {
    expect(
      isIssuable({
        status: "approved",
        scope: "attendee",
        issuedAt: null,
        deletedAt: null,
      }),
    ).toBe(true);
    expect(
      isIssuable({
        status: "pending",
        scope: "attendee",
        issuedAt: null,
        deletedAt: null,
      }),
    ).toBe(false);
    expect(
      isIssuable({
        status: "declined",
        scope: "attendee",
        issuedAt: null,
        deletedAt: null,
      }),
    ).toBe(false);
    expect(
      isIssuable({
        status: "revoked",
        scope: "attendee",
        issuedAt: null,
        deletedAt: null,
      }),
    ).toBe(false);
    expect(
      isIssuable({
        status: "approved",
        scope: "attendee",
        issuedAt: new Date(),
        deletedAt: null,
      }),
    ).toBe(false);
    expect(
      isIssuable({
        status: "approved",
        scope: "attendee",
        issuedAt: null,
        deletedAt: new Date(),
      }),
    ).toBe(false);
    // Order-scoped request rows are review-only in MVP (spec 0032).
    expect(
      isIssuable({
        status: "approved",
        scope: "order",
        issuedAt: null,
        deletedAt: null,
      }),
    ).toBe(false);
  });
});

describe("isIssueUndoable", () => {
  it("is true only for a currently-issued, non-deleted row", () => {
    expect(isIssueUndoable({ issuedAt: new Date(), deletedAt: null })).toBe(
      true,
    );
    expect(isIssueUndoable({ issuedAt: null, deletedAt: null })).toBe(false);
    expect(
      isIssueUndoable({ issuedAt: new Date(), deletedAt: new Date() }),
    ).toBe(false);
  });
});

describe("orderByCreatedAtThenId", () => {
  it("orders by created_at then id, deterministically", () => {
    const ordered = orderByCreatedAtThenId([
      { id: "b", createdAt: new Date("2026-01-02T00:00:00Z") },
      { id: "a", createdAt: new Date("2026-01-02T00:00:00Z") },
      { id: "z", createdAt: new Date("2026-01-01T00:00:00Z") },
    ]);
    expect(ordered.map((row) => row.id)).toEqual(["z", "a", "b"]);
  });
});

describe("selectIssuableOrdered", () => {
  it("keeps only issuable rows, ordered oldest-first", () => {
    type Row = {
      id: string;
      status: "pending" | "approved" | "declined" | "revoked";
      scope: "attendee" | "order";
      issuedAt: Date | null;
      deletedAt: Date | null;
      createdAt: Date;
    };
    const base: Omit<Row, "id" | "createdAt"> = {
      status: "approved",
      scope: "attendee",
      issuedAt: null,
      deletedAt: null,
    };
    const rows: Row[] = [
      { ...base, id: "later", createdAt: new Date("2026-01-03T00:00:00Z") },
      {
        ...base,
        id: "issued",
        issuedAt: new Date(),
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
      { ...base, id: "earlier", createdAt: new Date("2026-01-02T00:00:00Z") },
      {
        ...base,
        id: "pending",
        status: "pending",
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
    ];
    expect(selectIssuableOrdered(rows).map((row) => row.id)).toEqual([
      "earlier",
      "later",
    ]);
  });
});
