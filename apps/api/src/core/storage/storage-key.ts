import { randomBytes } from "node:crypto";

export type StorageKeyInput =
  | {
      kind: "workspace_logo";
      fileId: string;
      workspaceId?: string | null | undefined;
    }
  | {
      kind: "event_image";
      fileId: string;
      workspaceId?: string | null | undefined;
      eventId?: string | null | undefined;
    }
  | {
      kind: "user_avatar";
      fileId: string;
      userId?: string | null | undefined;
    }
  | {
      kind: "template_media";
      fileId: string;
      workspaceId?: string | null | undefined;
      eventId?: string | null | undefined;
    };

/** Generates a server-only object key for one approved file slot. */
export const createStorageKey = (input: StorageKeyInput): string => {
  assertPresent(input.fileId, "fileId");
  const nonce = randomBytes(18).toString("base64url");

  if (input.kind === "workspace_logo") {
    assertPresent(input.workspaceId, "workspaceId");
    return `workspaces/${input.workspaceId}/logos/${input.fileId}/${nonce}`;
  }

  if (input.kind === "event_image") {
    assertPresent(input.workspaceId, "workspaceId");
    assertPresent(input.eventId, "eventId");
    return `workspaces/${input.workspaceId}/events/${input.eventId}/images/${input.fileId}/${nonce}`;
  }

  if (input.kind === "template_media") {
    assertPresent(input.workspaceId, "workspaceId");
    assertPresent(input.eventId, "eventId");
    return `workspaces/${input.workspaceId}/events/${input.eventId}/template-media/${input.fileId}/${nonce}`;
  }

  assertPresent(input.userId, "userId");
  return `users/${input.userId}/avatars/${input.fileId}/${nonce}`;
};

function assertPresent(
  value: string | null | undefined,
  label: string,
): asserts value is string {
  if (!value) throw new Error(`${label} is required`);
}
