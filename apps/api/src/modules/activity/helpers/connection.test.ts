import {
  type ActivityLog,
  encodeWorkspaceActivityCursor,
} from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import {
  parseActivityConnectionCursor,
  parseActivityConnectionFirst,
  toActivityConnection,
} from "./connection";

const activityRow = {
  id: "activity-1",
  workspaceId: "workspace-1",
  eventId: null,
  actorType: "user",
  actorUserId: "user-1",
  actorLabel: "Tester",
  type: "workspace.updated",
  summary: "Updated workspace",
  targetType: "workspace",
  targetId: "workspace-1",
  metadata: { name: { from: "Old", to: "New" } },
  createdAt: new Date("2026-05-01T00:00:00.000Z"),
} satisfies ActivityLog;

describe("activity connection helpers", () => {
  it("parses the shared page size bounds", () => {
    expect(parseActivityConnectionFirst(undefined)).toBe(25);
    expect(parseActivityConnectionFirst(1)).toBe(1);
    expect(parseActivityConnectionFirst(100)).toBe(100);
  });

  it.each([0, 101, 1.5])("rejects invalid page size %s", (first) => {
    expect(() => parseActivityConnectionFirst(first)).toThrow(ApiError);
  });

  it("parses the shared activity keyset cursor", () => {
    const cursor = {
      createdAt: "2026-05-15T12:34:56.789123Z",
      id: "9a33d8ce-5b6f-4c2d-9d7e-c2b6e4a1f123",
    };

    expect(
      parseActivityConnectionCursor(encodeWorkspaceActivityCursor(cursor)),
    ).toEqual(cursor);
  });

  it("rejects malformed activity cursors", () => {
    expect(() => parseActivityConnectionCursor("not-json")).toThrow(ApiError);
    const wrongShape = Buffer.from(
      JSON.stringify({ createdAt: "nope", id: 42 }),
    ).toString("base64url");
    expect(() => parseActivityConnectionCursor(wrongShape)).toThrow(ApiError);
  });

  it("maps repository activity pages to GraphQL connections", () => {
    expect(
      toActivityConnection({
        rows: [activityRow],
        cursors: ["cursor-1"],
        hasNextPage: true,
        endCursor: "cursor-1",
        totalCount: 2,
      }),
    ).toEqual({
      edges: [
        {
          cursor: "cursor-1",
          node: activityRow,
        },
      ],
      pageInfo: {
        hasNextPage: true,
        endCursor: "cursor-1",
      },
      totalCount: 2,
    });
  });
});
