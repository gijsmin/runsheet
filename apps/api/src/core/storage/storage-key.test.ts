import { describe, expect, it } from "vitest";
import { createStorageKey } from "./storage-key";

const FILE_ID = "11111111-1111-4111-8111-111111111111";
const WORKSPACE_ID = "22222222-2222-4222-8222-222222222222";
const EVENT_ID = "33333333-3333-4333-8333-333333333333";
const USER_ID = "44444444-4444-4444-8444-444444444444";

describe("createStorageKey", () => {
  it("generates workspace logo keys without filenames or extensions", () => {
    const key = createStorageKey({
      kind: "workspace_logo",
      fileId: FILE_ID,
      workspaceId: WORKSPACE_ID,
    });

    expect(key).toMatch(
      new RegExp(
        `^workspaces/${WORKSPACE_ID}/logos/${FILE_ID}/[A-Za-z0-9_-]+$`,
      ),
    );
    expect(key).not.toContain(".");
  });

  it("generates event image keys under the event scope", () => {
    const key = createStorageKey({
      kind: "event_image",
      fileId: FILE_ID,
      workspaceId: WORKSPACE_ID,
      eventId: EVENT_ID,
    });

    expect(key).toMatch(
      new RegExp(
        `^workspaces/${WORKSPACE_ID}/events/${EVENT_ID}/images/${FILE_ID}/[A-Za-z0-9_-]+$`,
      ),
    );
  });

  it("generates user avatar keys under the user scope", () => {
    const key = createStorageKey({
      kind: "user_avatar",
      fileId: FILE_ID,
      userId: USER_ID,
    });

    expect(key).toMatch(
      new RegExp(`^users/${USER_ID}/avatars/${FILE_ID}/[A-Za-z0-9_-]+$`),
    );
  });

  it("uses a unique nonce for every generated key", () => {
    const keys = new Set(
      Array.from({ length: 1000 }, () =>
        createStorageKey({
          kind: "workspace_logo",
          fileId: FILE_ID,
          workspaceId: WORKSPACE_ID,
        }),
      ),
    );

    expect(keys.size).toBe(1000);
  });

  it("rejects missing trusted ids for each kind", () => {
    expect(() =>
      createStorageKey({ kind: "workspace_logo", fileId: FILE_ID }),
    ).toThrow("workspaceId is required");
    expect(() =>
      createStorageKey({
        kind: "event_image",
        fileId: FILE_ID,
        workspaceId: WORKSPACE_ID,
      }),
    ).toThrow("eventId is required");
    expect(() =>
      createStorageKey({ kind: "user_avatar", fileId: FILE_ID }),
    ).toThrow("userId is required");
  });
});
