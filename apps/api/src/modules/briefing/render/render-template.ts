import type { TemplateType } from "@runsheet/validation";
import {
  getTemplateDefinition,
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
 * Supported today (preview only): the attendee context — `briefing_page` (page
 * surface) and `attendee_email` (email surface). Email surfaces additionally
 * resolve the subject and neutralize hybrid action-button targets (below). Order /
 * partner contexts and a real email send path remain forward-seams.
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

/**
 * Forward-seam — server-managed hybrid action URLs.
 *
 * Required hybrid action blocks (attendee-email confirmation/action button,
 * order-email open-worksheet button, order-page submit) must resolve their action
 * target from the surface at render time, never from user-authored content
 * (`actionEditable: false`). In **preview** the action is never live, so the
 * target is dropped (`neutralizeEmailActions`) and the button renders as a
 * non-clickable, system-managed action. When a real email send path lands, pass
 * the resolved per-recipient targets here and inject them in place of the drop.
 */
export type HybridActionUrls = Readonly<Record<string, string>>;

/**
 * Drops the (author-supplied) `href` of every `email_button` so a hybrid action
 * block never previews with a user-authored target — its action is server-managed
 * (`actionEditable: false`). Recurses into the container blocks so a nested action
 * button is covered too. Other buttons (generic `button`, `actionEditable: true`)
 * keep their author target.
 */
const stripEmailActionHref = (block: ResolvedBlockNode): ResolvedBlockNode => {
  switch (block.type) {
    case "email_button":
      return { ...block, href: null };
    case "callout":
    case "listItem":
      return { ...block, content: block.content.map(stripEmailActionHref) };
    case "bulletList":
    case "orderedList":
      return {
        ...block,
        content: block.content.map((item) => ({
          ...item,
          content: item.content.map(stripEmailActionHref),
        })),
      };
    default:
      return block;
  }
};

const neutralizeEmailActions = (
  model: TemplateRenderModel,
): TemplateRenderModel => ({
  ...model,
  content: model.content.map(stripEmailActionHref),
});

/**
 * Validates the persisted content against its template definition (structure +
 * per-type allow-lists + required blocks) and, on success, builds the resolved,
 * safe render model. For email surfaces it also requires a subject (resolved
 * against the same bounded context) and neutralizes hybrid action targets.
 * Returns a typed status — never throws for invalid content.
 */
export const renderTemplate = async (args: {
  document: unknown;
  type: TemplateType;
  context: RenderTemplateContext;
  /** Raw email subject (email types); resolved against the same attendee context. */
  subject?: string | undefined;
  /** Reserved forward-seam — real per-recipient action URLs at send time. */
  actionUrls?: HybridActionUrls;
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
  const model = isEmailSurface ? neutralizeEmailActions(built) : built;

  return isEmailSurface
    ? { status: "ok", model, subject: resolvedSubject }
    : { status: "ok", model };
};
