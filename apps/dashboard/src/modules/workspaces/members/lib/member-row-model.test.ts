import { describe, expect, it } from "vitest";
import type { WorkspaceInvitationRow } from "@/modules/workspaces/members/api/use-workspace-members";
import {
  classifyEventAccess,
  toMemberListRows,
} from "@/modules/workspaces/members/lib/member-row-model";

describe("classifyEventAccess", () => {
  it("returns all-events when the workspace role grants every event", () => {
    expect(
      classifyEventAccess({ allEvents: true, specificEventCount: 0 }),
    ).toBe("all-events");
    expect(
      classifyEventAccess({ allEvents: true, specificEventCount: 5 }),
    ).toBe("all-events");
  });

  it("returns specific-events when at least one event membership exists", () => {
    expect(
      classifyEventAccess({ allEvents: false, specificEventCount: 1 }),
    ).toBe("specific-events");
  });

  it("returns no-event-access at the boundary of zero specific events", () => {
    expect(
      classifyEventAccess({ allEvents: false, specificEventCount: 0 }),
    ).toBe("no-event-access");
  });
});

describe("member row model", () => {
  it("uses invitation event access summaries for pending invitation rows", () => {
    const rows = toMemberListRows(
      [],
      [
        invitation("owner@example.com", true, 0),
        invitation("specific@example.com", false, 2),
        invitation("viewer@example.com", false, 0),
      ],
    );

    expect(
      rows.map((row) => [row.email, row.eventAccess, row.eventAccessCount]),
    ).toEqual([
      ["owner@example.com", "all-events", 0],
      ["specific@example.com", "specific-events", 2],
      ["viewer@example.com", "no-event-access", 0],
    ]);
  });
});

function invitation(
  email: string,
  allEvents: boolean,
  specificEventCount: number,
): WorkspaceInvitationRow {
  return {
    id: `inv_${email}`,
    email,
    createdAt: "2026-05-15T10:00:00.000Z",
    role: {
      id: `role_${email}`,
      name: email.startsWith("owner") ? "Owner" : "Viewer",
      permissions: [],
    },
    eventAccessSummary: { allEvents, specificEventCount },
  } as unknown as WorkspaceInvitationRow;
}
