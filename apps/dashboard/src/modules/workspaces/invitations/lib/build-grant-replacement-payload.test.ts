import { describe, expect, it } from "vitest";
import { buildGrantReplacementPayload } from "./build-grant-replacement-payload";

const A = { eventId: "ev-a", roleId: "er-a" };
const B = { eventId: "ev-b", roleId: "er-b" };
const C = { eventId: "ev-c", roleId: "er-c" };

describe("buildGrantReplacementPayload", () => {
  it("adds a grant to the existing set", () => {
    expect(
      buildGrantReplacementPayload({
        currentGrants: [A, B],
        change: { kind: "add", grant: C },
      }),
    ).toEqual([A, B, C]);
  });

  it("no-ops on exact duplicate add", () => {
    expect(
      buildGrantReplacementPayload({
        currentGrants: [A],
        change: { kind: "add", grant: A },
      }),
    ).toEqual([A]);
  });

  it("removes a grant by (eventId, roleId)", () => {
    expect(
      buildGrantReplacementPayload({
        currentGrants: [A, B, C],
        change: { kind: "remove", eventId: "ev-b", roleId: "er-b" },
      }),
    ).toEqual([A, C]);
  });

  it("update-role rewrites the targeted entry in place and preserves order", () => {
    expect(
      buildGrantReplacementPayload({
        currentGrants: [A, B, C],
        change: {
          kind: "updateRole",
          eventId: "ev-b",
          currentRoleId: "er-b",
          nextRoleId: "er-bb",
        },
      }),
    ).toEqual([A, { eventId: "ev-b", roleId: "er-bb" }, C]);
  });

  it("update-role no-ops when role is unchanged", () => {
    expect(
      buildGrantReplacementPayload({
        currentGrants: [A, B],
        change: {
          kind: "updateRole",
          eventId: "ev-a",
          currentRoleId: "er-a",
          nextRoleId: "er-a",
        },
      }),
    ).toEqual([A, B]);
  });

  it("update-role doesn't touch other rows", () => {
    const result = buildGrantReplacementPayload({
      currentGrants: [A, B, C],
      change: {
        kind: "updateRole",
        eventId: "ev-c",
        currentRoleId: "er-c",
        nextRoleId: "er-cc",
      },
    });
    expect(result[0]).toEqual(A);
    expect(result[1]).toEqual(B);
  });

  // Staleness is handled upstream by `filterNonStaleGrants` (see its test), so
  // the builder receives only valid grants and stays staleness-agnostic.
});
