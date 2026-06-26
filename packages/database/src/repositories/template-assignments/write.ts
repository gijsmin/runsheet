import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type NewTemplateAssignment, templateAssignments } from "../../schema";
import type { DbClient } from "../../types";
import { assignmentSlotWhere } from "./slot";
import type {
  TemplateAssignmentSlot,
  UpsertTemplateAssignmentInput,
} from "./types";

/** Write-model mutations for template assignments (one row per slot). */
export const createTemplateAssignmentWriteRepository = (db: DbClient) => ({
  /** Sets a slot's assignment (template or `disabled`), creating or replacing it. */
  upsertAssignmentBySlot: async (input: UpsertTemplateAssignmentInput) => {
    const existing = await db
      .select()
      .from(templateAssignments)
      .where(assignmentSlotWhere(input))
      .limit(1)
      .then(([row]) => row ?? null);
    if (existing) {
      return db
        .update(templateAssignments)
        .set({
          mode: input.mode,
          templateId: input.templateId,
          updatedBy: input.actorUserId,
          updatedAt: new Date(),
        })
        .where(eq(templateAssignments.id, existing.id))
        .returning()
        .then(([row]) => {
          if (!row) {
            return throwRepoInvariant(
              "template_assignments",
              "upsertAssignmentBySlot",
              "update returned no rows",
            );
          }
          return row;
        });
    }
    const values: NewTemplateAssignment = {
      workspaceId: input.workspaceId,
      eventId: input.eventId,
      templateType: input.templateType,
      guestlistId: input.guestlistId,
      segmentId: input.segmentId,
      mode: input.mode,
      templateId: input.templateId,
      createdBy: input.actorUserId,
      updatedBy: input.actorUserId,
    };
    return db
      .insert(templateAssignments)
      .values(values)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "template_assignments",
            "upsertAssignmentBySlot",
            "insert returned no rows",
          );
        }
        return row;
      });
  },

  /** Removes a slot's assignment; returns the deleted row or null if none. */
  deleteAssignmentBySlot: (slot: TemplateAssignmentSlot) =>
    db
      .delete(templateAssignments)
      .where(assignmentSlotWhere(slot))
      .returning()
      .then(([row]) => row ?? null),
});
