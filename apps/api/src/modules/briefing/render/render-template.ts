import type { TemplateType } from "@runsheet/validation";
import { validateAgainstTemplateDefinition } from "@runsheet/validation";
import { type BuildModelDeps, buildTemplateRenderModel } from "./build-model";
import type { TemplateRenderModel } from "./model";

/**
 * Shared template render foundation (spec 0031 / docs/domains/template-rendering.md).
 *
 * Generalizes the validate → build step the briefing pipeline already performs,
 * so preview (and, later, attendee/order email + the order worksheet) can render
 * through one path. It is **additive**: the public briefing route
 * (`renderResolvedBriefing`) keeps its own structural validation + orchestration
 * unchanged; both reuse `buildTemplateRenderModel`.
 *
 * Phase 3A supports `briefing_page` + the attendee context only. The render model
 * it emits is the existing `TemplateRenderModel` (the external briefing renderer's
 * contract).
 */

/**
 * The render context. Phase 3A has only the attendee context (the briefing data
 * bag + build deps). Order/partner contexts are a forward-seam (Phase 3B).
 */
export type RenderTemplateContext = {
  kind: "attendee";
  deps: BuildModelDeps;
};

export type RenderTemplateResult =
  | { status: "ok"; model: TemplateRenderModel }
  | { status: "missing_required_block"; message: string }
  | { status: "invalid_content"; message: string };

/**
 * Forward-seam — server-managed hybrid action URLs.
 *
 * Required hybrid action blocks (attendee-email confirmation/action button,
 * order-email open-worksheet button, order-page submit) must resolve their action
 * target from the surface at render time, never from user-authored content
 * (`actionEditable: false`). `briefing_page` has no required action block, so no
 * injection happens in Phase 3A. When email/order rendering lands, pass the
 * resolved targets here and inject them in the builder for the hybrid kinds.
 */
export type HybridActionUrls = Readonly<Record<string, string>>;

/**
 * Validates the persisted content against its template definition (structure +
 * per-type allow-lists + required blocks) and, on success, builds the resolved,
 * safe render model. Returns a typed status — never throws for invalid content.
 */
export const renderTemplate = async (args: {
  document: unknown;
  type: TemplateType;
  context: RenderTemplateContext;
  /** Reserved forward-seam (Phase 3B); unused for `briefing_page`. */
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

  const model = await buildTemplateRenderModel(
    validation.document,
    args.context.deps,
  );
  return { status: "ok", model };
};
