import { isAccessKeyFormat } from "@runsheet/auth/access-key";
import type { Attendee, Repositories } from "@runsheet/database";

export type BriefingContext = {
  attendeeId: string;
  eventId: string;
  workspaceId: string;
  guestlistId: string;
};

/**
 * Outcome of resolving a raw access key to a renderable attendee context.
 * `invalid_key` (bad format or unknown key) is enumeration-probing and counts
 * toward the invalid-key rate-limit bucket; `gated` is a real key for a
 * non-renderable attendee (declined/deleted-event/etc.) and is not counted.
 * Both `invalid_key` and `gated` collapse to a single generic `unavailable`
 * response — no distinct oracle.
 */
export type ResolveBriefingContextResult =
  | { kind: "ok"; context: BriefingContext; attendee: Attendee }
  | { kind: "invalid_key" }
  | { kind: "gated" };

type ContextRepos = Pick<Repositories, "attendees" | "events" | "workspaces">;

/**
 * Resolves a raw access key to a bounded attendee context (spec 0037 §Access
 * Model). Direct indexed lookup — no hashing, no `TOKEN_SECRET`. The resolved
 * scope never satisfies `requireAuth`. Side-effect free (the counter touch +
 * activity live in the orchestrator/task 09).
 */
export const resolveBriefingContext = async (
  repos: ContextRepos,
  rawKey: string,
): Promise<ResolveBriefingContextResult> => {
  // Format check first (pre-DB) — short-circuits malformed probes.
  if (!isAccessKeyFormat(rawKey)) return { kind: "invalid_key" };

  // Direct lookup on the partial unique index (live rows only). Unknown key =
  // enumeration probe.
  const attendee = await repos.attendees.findByAccessKey(rawKey);
  if (!attendee) return { kind: "invalid_key" };

  // The key is real from here; gate failures are "gated", not probes.
  // findByAccessKey already excludes soft-deleted rows. Only Approved renders.
  if (attendee.status !== "approved") return { kind: "gated" };

  const event = await repos.events.findById(attendee.eventId);
  if (!event || event.deletedAt !== null || event.status === "archived") {
    return { kind: "gated" };
  }

  const workspace = await repos.workspaces.findById(attendee.workspaceId);
  if (!workspace || workspace.deactivatedAt !== null) return { kind: "gated" };

  return {
    kind: "ok",
    attendee,
    context: {
      attendeeId: attendee.id,
      eventId: attendee.eventId,
      workspaceId: attendee.workspaceId,
      guestlistId: attendee.guestlistId,
    },
  };
};
