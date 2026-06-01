import type { InviteEventGrantDraftRow } from "./invite-event-grant-draft";

export type InviteEventGrantPayload =
  | readonly { eventId: string; roleId: string }[]
  | undefined;

/**
 * Builds the `eventGrants` payload for `inviteWorkspaceMember`.
 *
 * - When `allEvents` is `true` (the selected workspace role grants workspace-wide
 *   event access), the picker collapses to the "All events" pill and the
 *   payload is `undefined` — the backend never receives per-event grants.
 * - Otherwise the payload is the deduped draft array in input order.
 */
export const buildInviteEventGrantPayload = (args: {
  draft: readonly InviteEventGrantDraftRow[];
  allEvents: boolean;
}): InviteEventGrantPayload => {
  if (args.allEvents) return undefined;
  const seen = new Set<string>();
  const result: { eventId: string; roleId: string }[] = [];
  for (const row of args.draft) {
    const dedupeKey = `${row.eventId}:${row.roleId}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push({ eventId: row.eventId, roleId: row.roleId });
  }
  return result;
};
