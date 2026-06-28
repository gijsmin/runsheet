import type { TemplateType } from "@runsheet/validation";
import {
  getTemplateDefinition,
  isSafeHref,
  validateAgainstTemplateDefinition,
} from "@runsheet/validation";
import { type BuildModelDeps, buildTemplateRenderModel } from "./build-model";
import type { ResolvedBlockNode, TemplateRenderModel } from "./model";
import { resolveSubject } from "./resolve-subject";

/**
 * Shared template render foundation (spec 0031 / docs/domains/template-rendering.md).
 *
 * Generalizes the validate → build step the briefing pipeline already performs,
 * so preview (and, later, the order worksheet + a real email send path) can render
 * through one path. It is **additive**: the public briefing route
 * (`renderResolvedBriefing`) keeps its own structural validation + orchestration
 * unchanged; both reuse `buildTemplateRenderModel`.
 *
 * Supported today: the attendee context — `briefing_page` (page surface) and
 * `attendee_email` (email surface). Email surfaces additionally resolve the
 * subject and apply server-managed hybrid action-button targets — injected from
 * `actionUrls` when supplied, dropped (non-clickable) in preview. Order / partner
 * contexts and a real email send path remain forward-seams.
 */

/**
 * The render context. Both supported types share the attendee context (the
 * briefing data bag + build deps). Order/partner contexts are a forward-seam.
 */
export type RenderTemplateContext = {
  kind: "attendee";
  deps: BuildModelDeps;
};

export type RenderTemplateResult =
  | { status: "ok"; model: TemplateRenderModel; subject?: string | undefined }
  | { status: "missing_required_block"; message: string }
  | { status: "invalid_content"; message: string }
  | { status: "missing_subject"; message: string };

/** Hybrid action block kinds whose target is server-owned (`actionEditable: false`). */
export type HybridActionBlockKind = "email_button";

/**
 * Server-managed targets for hybrid action blocks, keyed by block kind.
 *
 * Required hybrid action blocks (the attendee-email action button today; order
 * surfaces later) must resolve their target from the surface at render time, never
 * from user-authored content. A supplied target is injected (validated safe); an
 * absent one (e.g. preview) drops the action so the button renders non-clickable.
 * The email **send** path supplies the resolved per-recipient URL here.
 */
export type HybridActionUrls = Partial<Record<HybridActionBlockKind, string>>;

/** A server-owned URL is injected only when present and scheme-safe. */
const resolveActionHref = (url: string | undefined): string | null =>
  url && isSafeHref(url) ? url : null;

/**
 * Applies server-managed targets to hybrid action buttons. `email_button` is
 * `actionEditable: false`, so its target never comes from authored content: it is
 * the injected `actionUrls.email_button` (validated) or `null` when none is
 * supplied (preview → a non-clickable, neutralized button). Recurses into the
 * container blocks. Other buttons (generic `button`, `actionEditable: true`) keep
 * their author target.
 */
const applyEmailActionHref = (
  block: ResolvedBlockNode,
  actionUrls: HybridActionUrls | undefined,
): ResolvedBlockNode => {
  switch (block.type) {
    case "email_button":
      return { ...block, href: resolveActionHref(actionUrls?.email_button) };
    case "callout":
    case "listItem":
      return {
        ...block,
        content: block.content.map((child) =>
          applyEmailActionHref(child, actionUrls),
        ),
      };
    case "bulletList":
    case "orderedList":
      return {
        ...block,
        content: block.content.map((item) => ({
          ...item,
          content: item.content.map((child) =>
            applyEmailActionHref(child, actionUrls),
          ),
        })),
      };
    default:
      return block;
  }
};

const applyEmailActions = (
  model: TemplateRenderModel,
  actionUrls: HybridActionUrls | undefined,
): TemplateRenderModel => ({
  ...model,
  content: model.content.map((block) =>
    applyEmailActionHref(block, actionUrls),
  ),
});

/**
 * Validates the persisted content against its template definition (structure +
 * per-type allow-lists + required blocks) and, on success, builds the resolved,
 * safe render model. For email surfaces it also requires a subject (resolved
 * against the same bounded context) and applies server-managed hybrid action
 * targets (injected from `actionUrls`, or dropped in preview).
 * Returns a typed status — never throws for invalid content.
 */
export const renderTemplate = async (args: {
  document: unknown;
  type: TemplateType;
  context: RenderTemplateContext;
  /** Raw email subject (email types); resolved against the same attendee context. */
  subject?: string | undefined;
  /** Server-managed targets for hybrid action buttons (email surface). */
  actionUrls?: HybridActionUrls | undefined;
}): Promise<RenderTemplateResult> => {
  const validation = validateAgainstTemplateDefinition(
    args.document,
    args.type,
  );
  if (!validation.success) {
    return validation.error.code === "MISSING_REQUIRED_BLOCK"
      ? { status: "missing_required_block", message: validation.error.message }
      : { status: "invalid_content", message: validation.error.message };
  }

  const isEmailSurface = getTemplateDefinition(args.type).surface === "email";

  // Email surfaces require a subject. The check is on the author-supplied value
  // (a subject that only contains an unresolved variable still counts as set);
  // resolution then follows the same rules as the body (unknown → empty string).
  let resolvedSubject: string | undefined;
  if (isEmailSurface) {
    if ((args.subject ?? "").trim().length === 0) {
      return {
        status: "missing_subject",
        message: "This email needs a subject before it can be previewed.",
      };
    }
    resolvedSubject = resolveSubject(
      args.subject ?? "",
      args.context.deps.data,
    );
  }

  const built = await buildTemplateRenderModel(
    validation.document,
    args.context.deps,
  );
  const model = isEmailSurface
    ? applyEmailActions(built, args.actionUrls)
    : built;

  return isEmailSurface
    ? { status: "ok", model, subject: resolvedSubject }
    : { status: "ok", model };
};
