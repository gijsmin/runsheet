import { and, eq } from "drizzle-orm";
import type { TemplateType } from "../../enums";
import { templateAssignments } from "../../schema";
import type { DbClient } from "../../types";
import { assignmentSlotWhere } from "./slot";
import type { TemplateAssignmentSlot } from "./types";

/** Read-model queries for template assignments (workspace + event scoped). */
export const createTemplateAssignmentReadRepository = (db: DbClient) => ({
  /** The single assignment for an exact slot, or null. */
  findAssignmentBySlot: (slot: TemplateAssignmentSlot) =>
    db
      .select()
      .from(templateAssignments)
      .where(assignmentSlotWhere(slot))
      .limit(1)
      .then(([row]) => row ?? null),

  /** All assignments for an event + template type (backs the matrix + list API). */
  listAssignmentsForEventType: (args: {
    workspaceId: string;
    eventId: string;
    templateType: TemplateType;
  }) =>
    db
      .select()
      .from(templateAssignments)
      .where(
        and(
          eq(templateAssignments.workspaceId, args.workspaceId),
          eq(templateAssignments.eventId, args.eventId),
          eq(templateAssignments.templateType, args.templateType),
        ),
      ),
});
