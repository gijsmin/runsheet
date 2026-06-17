export type GrantReplacementGrant = {
  eventId: string;
  roleId: string;
};

export type GrantReplacementChange =
  | { kind: "add"; grant: GrantReplacementGrant }
  | { kind: "remove"; eventId: string; roleId: string }
  | {
      kind: "updateRole";
      eventId: string;
      currentRoleId: string;
      nextRoleId: string;
    };

/**
 * Pure helper that builds the **full replacement** `eventGrants` payload for
 * `inviteWorkspaceMember`. The drawer's inline-edit flow drives revoke-and-resend
 * through this helper so every change submits the new full set rather than a
 * delta — the spec's required semantics.
 *
 * - `add`: preserves existing rows in their original order and appends the new
 *   grant. No-ops when an exact `(eventId, roleId)` duplicate already exists.
 * - `remove`: drops the entry matched by `(eventId, roleId)`.
 * - `updateRole`: rewrites the targeted entry's `roleId` in place. No-ops when
 *   the role is unchanged.
 *
 * Callers pass the already-filtered, non-stale current grants (see
 * `filterNonStaleGrants`); this helper is staleness-agnostic and only adds,
 * removes, or rewrites the targeted entry. The drawer renders the "Will not
 * apply" badge using the classifier helper.
 */
export const buildGrantReplacementPayload = (args: {
  currentGrants: readonly GrantReplacementGrant[];
  change: GrantReplacementChange;
}): GrantReplacementGrant[] => {
  const current = args.currentGrants.map(toPlainGrant);
  switch (args.change.kind) {
    case "add": {
      const { grant } = args.change;
      if (
        current.some(
          (row) => row.eventId === grant.eventId && row.roleId === grant.roleId,
        )
      ) {
        return current;
      }
      return [...current, toPlainGrant(grant)];
    }
    case "remove": {
      const { eventId, roleId } = args.change;
      return current.filter(
        (row) => !(row.eventId === eventId && row.roleId === roleId),
      );
    }
    case "updateRole": {
      const { eventId, currentRoleId, nextRoleId } = args.change;
      if (currentRoleId === nextRoleId) return current;
      return current.map((row) =>
        row.eventId === eventId && row.roleId === currentRoleId
          ? { eventId, roleId: nextRoleId }
          : row,
      );
    }
  }
};

const toPlainGrant = (grant: GrantReplacementGrant): GrantReplacementGrant => ({
  eventId: grant.eventId,
  roleId: grant.roleId,
});
