import { describe, expect, it } from "vitest";
import {
  decodeWorkspaceActivityCursor,
  encodeWorkspaceActivityCursor,
} from "./workspace-feed-cursor";

describe("workspace activity cursor helpers", () => {
  it("round-trips a microsecond-precision createdAt/id keyset cursor", () => {
    const cursor = {
      createdAt: "2026-05-15T12:34:56.789123Z",
      id: "9a33d8ce-5b6f-4c2d-9d7e-c2b6e4a1f123",
    };

    expect(
      decodeWorkspaceActivityCursor(encodeWorkspaceActivityCursor(cursor)),
    ).toEqual(cursor);
  });

  it("decodes an old millisecond-only cursor shape (backward tolerance)", () => {
    const legacy = Buffer.from(
      JSON.stringify({
        createdAt: "2026-05-15T12:34:56.789Z",
        id: "9a33d8ce-5b6f-4c2d-9d7e-c2b6e4a1f123",
      }),
    ).toString("base64url");

    expect(decodeWorkspaceActivityCursor(legacy)).toEqual({
      createdAt: "2026-05-15T12:34:56.789Z",
      id: "9a33d8ce-5b6f-4c2d-9d7e-c2b6e4a1f123",
    });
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
