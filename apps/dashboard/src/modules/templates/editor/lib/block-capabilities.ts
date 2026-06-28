import {
  BLOCK_CATEGORY_BY_KIND,
  type BlockCapabilities,
  type BlockKind,
  resolveBaseBlockCapabilities,
} from "@runsheet/validation";

const KNOWN_BLOCK_KINDS: ReadonlySet<string> = new Set(
  Object.keys(BLOCK_CATEGORY_BY_KIND),
);

/**
 * Editor affordances for a selected block kind, or `null` for an unknown kind
 * (treated as unrestricted, so the contextual UI never crashes on an unexpected
 * node type).
 *
 * Type-independent on purpose: removability/duplicability are category-driven
 * (system/hybrid blocks are protected), and no *editable* kind is an enforced
 * required block — so the base capabilities match the per-type
 * `resolveBlockCapabilities` result for these affordances. The backend
 * (`validateAgainstTemplateDefinition`) remains the source of truth on save.
 */
export const editorBlockCapabilities = (
  kind: string,
): BlockCapabilities | null =>
  KNOWN_BLOCK_KINDS.has(kind)
    ? resolveBaseBlockCapabilities(kind as BlockKind)
    : null;

/**
 * True when a block kind may not be inserted again: it is non-duplicatable
 * (system/hybrid, e.g. the required `email_button` or `attendee_details`) and one
 * already exists in the document. Drives the insert menu's disabled state so a
 * required/hybrid block can't be added twice. Unknown kinds are never blocked.
 */
export const isSingleInstanceBlockUsed = (
  kind: string,
  presentKinds: ReadonlySet<string>,
): boolean =>
  editorBlockCapabilities(kind)?.duplicateable === false &&
  presentKinds.has(kind);
