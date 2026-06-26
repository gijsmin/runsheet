import type { AssignmentMode, TemplateType } from "../../enums";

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
