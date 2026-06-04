import type { GraphQLContext } from "@/core/graphql/context";
import { redactCustomFieldAuditPageRows } from "@/modules/attendees/helpers/custom-field-audit";
import { resolveEventPermissions } from "@/modules/events/helpers/permissions";

/**
 * Permission that gates seeing custom-field VALUES (not just which field
 * changed) in the activity log. A viewer lacking it gets the field-only shape.
 */
const CUSTOM_FIELD_VALUE_VIEW_PERMISSION = "guestlist.custom_fields.view";

type ActivityRowLike = {
  type: string;
  eventId: string | null;
  metadata: Record<string, unknown>;
};

/**
 * Server-side redaction shared by every activity feed (attendee target,
 * workspace, member). Strips custom-field display values from rows whose event
 * the viewer cannot see field values for; per-event permission is resolved once
 * per distinct event inside `redactCustomFieldAuditPageRows`.
 */
export const redactCustomFieldAuditForViewer = <T extends ActivityRowLike>(
  ctx: GraphQLContext,
  workspaceId: string,
  rows: readonly T[],
): Promise<T[]> =>
  redactCustomFieldAuditPageRows(rows, async (eventId) => {
    const permissions = await resolveEventPermissions(ctx, {
      workspaceId,
      eventId,
    });
    return permissions.has(CUSTOM_FIELD_VALUE_VIEW_PERMISSION);
  });
