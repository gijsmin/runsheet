import {
  type BlockCapabilities,
  resolveBaseBlockCapabilities,
} from "./block-capabilities";
import { type BlockKind, listBlocksForType } from "./block-registry";
import { DEFAULT_BLOCK_KINDS_BY_TYPE } from "./default-blocks";
import type { TemplateType } from "./enums";
import {
  listEnforcedRequiredKinds,
  listRequiredBlocks,
  type RequiredBlock,
} from "./required-blocks";

/** Where a template renders. */
export type TemplateSurface = "page" | "email" | "portal";
/** The data context a template resolves against. */
export type TemplateContext = "attendee" | "partner_order";

/**
 * The per-type contract the editor, validator, and (future) renderer all read:
 * the surface it renders to, the data context it resolves against, which blocks
 * it allows / requires / seeds, whether it has a subject, and per-block
 * capability overrides. Allowed variables and visibility rules continue to live
 * in the variable/condition catalogs (keyed by template type); this registry
 * adds the surface/context/required/default/capability layer on top.
 */
export type TemplateDefinition = {
  type: TemplateType;
  label: string;
  surface: TemplateSurface;
  context: TemplateContext;
  allowedBlocks: readonly BlockKind[];
  requiredBlocks: readonly RequiredBlock[];
  defaultBlocks: readonly BlockKind[];
  supportsSubject: boolean;
  supportsSectionTitles: boolean;
  supportsTemplateStyles: boolean;
  supportsVisibilityRules: boolean;
  capabilityOverrides?: Partial<Record<BlockKind, Partial<BlockCapabilities>>>;
};

// Allowed blocks derive from the block registry so the two never drift.
const allowedBlocksForType = (type: TemplateType): readonly BlockKind[] =>
  listBlocksForType(type).map((descriptor) => descriptor.kind);

const define = (
  type: TemplateType,
  base: Omit<
    TemplateDefinition,
    "type" | "allowedBlocks" | "requiredBlocks" | "defaultBlocks"
  >,
): TemplateDefinition => ({
  type,
  allowedBlocks: allowedBlocksForType(type),
  requiredBlocks: listRequiredBlocks(type),
  defaultBlocks: DEFAULT_BLOCK_KINDS_BY_TYPE[type],
  ...base,
});

export const TEMPLATE_DEFINITIONS: Record<TemplateType, TemplateDefinition> = {
  briefing_page: define("briefing_page", {
    label: "Briefing page",
    surface: "page",
    context: "attendee",
    supportsSubject: false,
    supportsSectionTitles: true,
    supportsTemplateStyles: true,
    supportsVisibilityRules: true,
  }),
  attendee_email: define("attendee_email", {
    label: "Attendee email",
    surface: "email",
    context: "attendee",
    supportsSubject: true,
    supportsSectionTitles: true,
    supportsTemplateStyles: true,
    supportsVisibilityRules: true,
  }),
  order_page: define("order_page", {
    label: "Partner order worksheet",
    surface: "portal",
    context: "partner_order",
    supportsSubject: false,
    supportsSectionTitles: true,
    supportsTemplateStyles: true,
    supportsVisibilityRules: false,
  }),
  order_email: define("order_email", {
    label: "Partner order email",
    surface: "email",
    context: "partner_order",
    supportsSubject: true,
    supportsSectionTitles: true,
    supportsTemplateStyles: true,
    supportsVisibilityRules: false,
  }),
};

/** The definition for a template type. */
export const getTemplateDefinition = (
  templateType: TemplateType,
): TemplateDefinition => TEMPLATE_DEFINITIONS[templateType];

/** All template definitions. */
export const listTemplateDefinitions = (): TemplateDefinition[] =>
  Object.values(TEMPLATE_DEFINITIONS);

/**
 * Type-aware block capabilities: the base (category + per-kind) capabilities,
 * narrowed by the template definition — visibility editing is gated on the
 * type's visibility-rule support, an enforced required block is never removable,
 * and per-definition overrides are applied before those locks.
 */
export const resolveBlockCapabilities = (
  kind: BlockKind,
  templateType: TemplateType,
): BlockCapabilities => {
  const definition = getTemplateDefinition(templateType);
  const merged: BlockCapabilities = {
    ...resolveBaseBlockCapabilities(kind),
    ...(definition.capabilityOverrides?.[kind] ?? {}),
  };
  const isRequired = listEnforcedRequiredKinds(templateType).includes(kind);
  return {
    ...merged,
    visibilityEditable:
      merged.visibilityEditable && definition.supportsVisibilityRules,
    removable: merged.removable && !isRequired,
  };
};
