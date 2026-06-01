import { describe, expect, it } from "vitest";
import {
  decodeWorkspaceActivityCursor,
  encodeWorkspaceActivityCursor,
} from "./workspace-feed-cursor";

describe("workspace activity cursor helpers", () => {
  it("round-trips a createdAt/id keyset cursor", () => {
    const cursor = {
      createdAt: new Date("2026-05-15T12:34:56.789Z"),
      id: "9a33d8ce-5b6f-4c2d-9d7e-c2b6e4a1f123",
    };

    expect(
      decodeWorkspaceActivityCursor(encodeWorkspaceActivityCursor(cursor)),
    ).toEqual(cursor);
  });

  it("returns null for malformed cursors", () => {
    expect(decodeWorkspaceActivityCursor("not-json")).toBeNull();
    expect(
      decodeWorkspaceActivityCursor(
        Buffer.from(JSON.stringify({ createdAt: "nope", id: 42 })).toString(
          "base64url",
        ),
      ),
    ).toBeNull();
  });
});
