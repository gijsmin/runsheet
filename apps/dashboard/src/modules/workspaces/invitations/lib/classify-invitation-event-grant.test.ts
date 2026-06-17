import { describe, expect, it } from "vitest";
import {
  classifyInvitationEventGrant,
  filterNonStaleGrants,
} from "./classify-invitation-event-grant";

const event = (overrides: Record<string, unknown> = {}) => ({
  status: "ACTIVE",
  archivedAt: null,
  deletedAt: null,
  ...overrides,
});
const role = (overrides: Record<string, unknown> = {}) => ({
  isDeleted: false,
  deletedAt: null,
  ...overrides,
});

describe("classifyInvitationEventGrant", () => {
  it("classifies an active event with a non-deleted role as valid", () => {
    expect(
      classifyInvitationEventGrant({ event: event(), role: role() }),
    ).toEqual({
      kind: "valid",
    });
  });

  it("classifies a deleted event as stale-event-deleted", () => {
    expect(
      classifyInvitationEventGrant({
        event: event({ deletedAt: "2026-01-01T00:00:00Z" }),
        role: role(),
      }),
    ).toEqual({ kind: "stale-event-deleted" });
  });

  it("classifies an archived event as stale-event-archived (status uppercase)", () => {
    expect(
      classifyInvitationEventGrant({
        event: event({ status: "ARCHIVED" }),
        role: role(),
      }),
    ).toEqual({ kind: "stale-event-archived" });
  });

  it("classifies an archived event via archivedAt timestamp", () => {
    expect(
      classifyInvitationEventGrant({
        event: event({ archivedAt: "2026-01-01T00:00:00Z" }),
        role: role(),
      }),
    ).toEqual({ kind: "stale-event-archived" });
  });

  it("classifies a deleted role as stale-role-deleted", () => {
    expect(
      classifyInvitationEventGrant({
        event: event(),
        role: role({ isDeleted: true }),
      }),
    ).toEqual({ kind: "stale-role-deleted" });
  });

  it("prefers event-deleted over event-archived when both apply", () => {
    expect(
      classifyInvitationEventGrant({
        event: event({ status: "ARCHIVED", deletedAt: "2026-01-01T00:00:00Z" }),
        role: role(),
      }),
    ).toEqual({ kind: "stale-event-deleted" });
  });

  it("prefers event-archived over role-deleted when both apply", () => {
    expect(
      classifyInvitationEventGrant({
        event: event({ status: "ARCHIVED" }),
        role: role({ isDeleted: true }),
      }),
    ).toEqual({ kind: "stale-event-archived" });
  });

  it("prefers event-deleted over role-deleted when both apply", () => {
    expect(
      classifyInvitationEventGrant({
        event: event({ deletedAt: "2026-01-01T00:00:00Z" }),
        role: role({ isDeleted: true }),
      }),
    ).toEqual({ kind: "stale-event-deleted" });
  });

  it("treats role.deletedAt as deleted when isDeleted is missing", () => {
    expect(
      classifyInvitationEventGrant({
        event: event(),
        role: { deletedAt: "2026-01-01T00:00:00Z" },
      }),
    ).toEqual({ kind: "stale-role-deleted" });
  });
});

describe("filterNonStaleGrants", () => {
  const grant = (
    id: string,
    opts: {
      event?: Record<string, unknown>;
      role?: Record<string, unknown>;
    } = {},
  ) => ({
    event: { id: `ev-${id}`, ...event(opts.event) },
    role: { id: `er-${id}`, ...role(opts.role) },
  });

  it("keeps only valid grants as bare { eventId, roleId } and preserves order", () => {
    const grants = [
      grant("a"),
      grant("b", { event: { deletedAt: "2026-01-01T00:00:00Z" } }),
      grant("c", { event: { status: "ARCHIVED" } }),
      grant("d", { role: { isDeleted: true } }),
      grant("e"),
    ];

    expect(filterNonStaleGrants(grants)).toEqual([
      { eventId: "ev-a", roleId: "er-a" },
      { eventId: "ev-e", roleId: "er-e" },
    ]);
  });

  it("returns an empty list when every grant is stale", () => {
    expect(
      filterNonStaleGrants([
        grant("a", { event: { deletedAt: "2026-01-01T00:00:00Z" } }),
        grant("b", { role: { deletedAt: "2026-01-01T00:00:00Z" } }),
      ]),
    ).toEqual([]);
  });
});
