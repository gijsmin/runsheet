import { validateTemplateContent } from "./content-validation";
import type { BlockNode, TemplateDocument } from "./document";
import type { TemplateType } from "./enums";
import { listRequiredBlocks } from "./required-blocks";

export type TemplateDefinitionErrorCode =
  | "INVALID_CONTENT"
  | "MISSING_REQUIRED_BLOCK";

export type TemplateDefinitionError = {
  code: TemplateDefinitionErrorCode;
  message: string;
  path: (string | number)[];
};

export type TemplateDefinitionValidationResult =
  | { success: true; document: TemplateDocument }
  | { success: false; error: TemplateDefinitionError };

// Block kinds whose `content` holds child BLOCK nodes (vs inline content).
const BLOCK_CONTAINER_TYPES: ReadonlySet<string> = new Set([
  "bulletList",
  "orderedList",
  "listItem",
  "callout",
  "conditional_content",
  "section",
]);

const collect = (nodes: readonly BlockNode[], into: Set<string>): void => {
  for (const node of nodes) {
    into.add(node.type);
    if (
      BLOCK_CONTAINER_TYPES.has(node.type) &&
      "content" in node &&
      Array.isArray(node.content)
    ) {
      collect(node.content as BlockNode[], into);
    }
  }
};

/** The set of block kinds present anywhere in a document (deep). */
export const collectBlockKinds = (document: TemplateDocument): Set<string> => {
  const kinds = new Set<string>();
  collect(document.content, kinds);
  return kinds;
};

/**
 * Validates content against a template type's definition: first the strict,
 * type-scoped content rules (`validateTemplateContent` — shape, allowed
 * blocks/variables/conditions, safe hrefs, size/depth caps), then required-block
 * presence. Only the `enforced` requirements are checked; `forward_seam`
 * requirements (whose block kinds do not exist yet) are not enforced, so authors
 * are never blocked on a kind they cannot insert.
 *
 * This is additive: `validateTemplateContent` (consumed by the briefing render
 * path and the existing CRUD resolvers) is left unchanged.
 */
export const validateAgainstTemplateDefinition = (
  content: unknown,
  templateType: TemplateType,
): TemplateDefinitionValidationResult => {
  const base = validateTemplateContent(content, templateType);
  if (!base.success) {
    return {
      success: false,
      error: {
        code: "INVALID_CONTENT",
        message: base.error.message,
        path: base.error.path,
      },
    };
  }

  const present = collectBlockKinds(base.document);
  for (const required of listRequiredBlocks(templateType)) {
    if (required.status !== "enforced") continue;
    if (!present.has(required.kind)) {
      return {
        success: false,
        error: {
          code: "MISSING_REQUIRED_BLOCK",
          message: `Missing required block "${required.label}" (${required.kind}) for ${templateType} templates`,
          path: ["content"],
        },
      };
    }
  }

  return { success: true, document: base.document };
};
