import { and, eq, isNull } from "drizzle-orm";
import { templateAssignments } from "../../schema";
import type { TemplateAssignmentSlot } from "./types";

/** WHERE matching exactly one slot, treating null guestlist/segment as IS NULL. */
export const assignmentSlotWhere = (slot: TemplateAssignmentSlot) =>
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
