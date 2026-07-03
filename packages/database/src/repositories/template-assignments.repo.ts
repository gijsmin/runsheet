import { and, eq, isNull } from "drizzle-orm";
import type { AssignmentMode, TemplateType } from "../enums";
import { throwRepoInvariant } from "../errors";
import { type NewTemplateAssignment, templateAssignments } from "../schema";
import type { DbClient } from "../types";

/** Identifies exactly one assignment slot (workspace + event scoped). */
export type TemplateAssignmentSlot = {
  workspaceId: string;
  eventId: string;
  templateType: TemplateType;
  guestlistId: string | null;
  segmentId: string | null;
};

/** Sets a slot's assignment to a template (`use_template`) or `disabled`. */
export type UpsertTemplateAssignmentInput = TemplateAssignmentSlot & {
  mode: AssignmentMode;
  templateId: string | null;
  actorUserId: string | null;
};

export type TemplateAssignmentsRepository = ReturnType<
  typeof createTemplateAssignmentsRepository
>;

/** Repository factory for the `template_assignments` table. */
export const createTemplateAssignmentsRepository = (db: DbClient) => ({
  // --- writes ---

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

  // --- reads ---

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

/** WHERE matching exactly one slot, treating null guestlist/segment as IS NULL. */
const assignmentSlotWhere = (slot: TemplateAssignmentSlot) =>
  and(
    eq(templateAssignments.workspaceId, slot.workspaceId),
    eq(templateAssignments.eventId, slot.eventId),
    eq(templateAssignments.templateType, slot.templateType),
    slot.guestlistId === null
      ? isNull(templateAssignments.guestlistId)
      : eq(templateAssignments.guestlistId, slot.guestlistId),
    slot.segmentId === null
      ? isNull(templateAssignments.segmentId)
      : eq(templateAssignments.segmentId, slot.segmentId),
  );
