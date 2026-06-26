import type { Repositories, Template, TemplateType } from "@runsheet/database";

/**
 * Where a resolved template (or the decision not to resolve one) came from.
 * Logged for observability; never includes secrets. There is deliberately no
 * legacy fallback source — `template_assignments` is the only source of truth.
 */
export type TemplateResolutionSource =
  | "segment"
  | "guestlist"
  | "event_default"
  | "disabled"
  | "unusable_assignment_fallthrough"
  | "none";

export type ResolveTemplateContext = {
  workspaceId: string;
  eventId: string;
  templateType: TemplateType;
  guestlistId: string | null;
  /** Segment slot is honored only in 0038C; pass null/undefined in 0038A. */
  segmentId?: string | null;
  /**
   * Whether to consult the event-default slot. Defaults to `false` so callers
   * (the briefing seam) fail safe — event-default exposure is opt-in only.
   */
  includeEventDefault?: boolean;
};

export type ResolveTemplateOutcome = {
  template: Template | null;
  source: TemplateResolutionSource;
  /**
   * Set only when `source === "unusable_assignment_fallthrough"`: the offending
   * assignment's template id + why it was unusable, for the admin alert. Never
   * a secret.
   */
  unusableTemplateId?: string | null;
  unusableReason?: string;
};

type ResolveRepos = Pick<Repositories, "templateAssignments" | "templates">;

type Slot = {
  guestlistId: string | null;
  segmentId: string | null;
  source: TemplateResolutionSource;
};

/** A template is usable only if live, of the right type, and in the same event/workspace. */
const isUsable = (
  template: Template | null,
  ctx: ResolveTemplateContext,
): template is Template =>
  template !== null &&
  template.deletedAt === null &&
  template.status === "active" &&
  template.type === ctx.templateType &&
  template.eventId === ctx.eventId &&
  template.workspaceId === ctx.workspaceId;

/**
 * Generic template resolver. Walks the slot precedence
 * segment → guestlist → event-default (the last only when `includeEventDefault`),
 * returning the most-specific *usable* template. A `disabled` slot stops
 * resolution with no fall-through; an unusable assignment falls through to the
 * next slot. Reads only `template_assignments` — no legacy fallback. Every read
 * is workspace + event scoped.
 */
export const resolveTemplate = async (
  repos: ResolveRepos,
  ctx: ResolveTemplateContext,
): Promise<ResolveTemplateOutcome> => {
  const slots: Slot[] = [];
  if (ctx.guestlistId && ctx.segmentId) {
    slots.push({
      guestlistId: ctx.guestlistId,
      segmentId: ctx.segmentId,
      source: "segment",
    });
  }
  if (ctx.guestlistId) {
    slots.push({
      guestlistId: ctx.guestlistId,
      segmentId: null,
      source: "guestlist",
    });
  }
  if (ctx.includeEventDefault === true) {
    slots.push({ guestlistId: null, segmentId: null, source: "event_default" });
  }

  let unusable: { templateId: string | null; reason: string } | undefined;

  for (const slot of slots) {
    const assignment = await repos.templateAssignments.findAssignmentBySlot({
      workspaceId: ctx.workspaceId,
      eventId: ctx.eventId,
      templateType: ctx.templateType,
      guestlistId: slot.guestlistId,
      segmentId: slot.segmentId,
    });
    if (!assignment) continue;
    if (assignment.mode === "disabled") {
      return { template: null, source: "disabled" };
    }
    const template = assignment.templateId
      ? await repos.templates.findById(assignment.templateId)
      : null;
    if (!isUsable(template, ctx)) {
      if (unusable === undefined) {
        unusable = {
          templateId: assignment.templateId,
          reason: template === null ? "missing" : "invalid",
        };
      }
      continue;
    }
    return { template, source: slot.source };
  }

  if (unusable !== undefined) {
    return {
      template: null,
      source: "unusable_assignment_fallthrough",
      unusableTemplateId: unusable.templateId,
      unusableReason: unusable.reason,
    };
  }
  return { template: null, source: "none" };
};
