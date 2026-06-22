import { isBlockAllowedForType } from "./block-registry";
import {
  type BlockNode,
  type InlineNode,
  type TemplateDocument,
  templateDocumentSchema,
} from "./document";
import type { TemplateType } from "./enums";
import { isVariableAllowedForType } from "./variable-catalog";

export type TemplateContentError = {
  message: string;
  path: (string | number)[];
};

export type TemplateContentValidationResult =
  | { success: true; document: TemplateDocument }
  | { success: false; error: TemplateContentError };

const MAX_NODES = 2000;
const MAX_DEPTH = 40;

class ContentValidationFailure extends Error {
  constructor(
    message: string,
    readonly path: (string | number)[],
  ) {
    super(message);
  }
}

type WalkState = { nodes: number };

const validateInline = (
  node: InlineNode,
  templateType: TemplateType,
  path: (string | number)[],
): void => {
  if (node.type !== "variable") return;
  const { scope, key } = node.attrs;
  if (!isVariableAllowedForType(scope, key, templateType)) {
    throw new ContentValidationFailure(
      `Variable "${scope}.${key}" is not allowed in ${templateType} templates`,
      path,
    );
  }
};

const validateBlock = (
  node: BlockNode,
  templateType: TemplateType,
  path: (string | number)[],
  depth: number,
  state: WalkState,
): void => {
  state.nodes += 1;
  if (state.nodes > MAX_NODES) {
    throw new ContentValidationFailure("Template content is too large", path);
  }
  if (depth > MAX_DEPTH) {
    throw new ContentValidationFailure(
      "Template content is too deeply nested",
      path,
    );
  }
  if (!isBlockAllowedForType(node.type, templateType)) {
    throw new ContentValidationFailure(
      `Block "${node.type}" is not allowed in ${templateType} templates`,
      path,
    );
  }

  switch (node.type) {
    case "paragraph":
    case "heading":
      node.content?.forEach((child, index) => {
        validateInline(child, templateType, [...path, "content", index]);
      });
      return;
    case "bulletList":
    case "orderedList":
      node.content.forEach((item, index) => {
        validateBlock(
          item,
          templateType,
          [...path, "content", index],
          depth + 1,
          state,
        );
      });
      return;
    case "listItem":
    case "callout":
      node.content.forEach((child, index) => {
        validateBlock(
          child,
          templateType,
          [...path, "content", index],
          depth + 1,
          state,
        );
      });
      return;
    case "button":
    case "email_button":
    case "order_button": {
      const variableHref = node.attrs.variableHref;
      if (
        variableHref &&
        !isVariableAllowedForType(
          variableHref.scope,
          variableHref.key,
          templateType,
        )
      ) {
        throw new ContentValidationFailure(
          `Variable "${variableHref.scope}.${variableHref.key}" is not allowed in ${templateType} templates`,
          [...path, "attrs", "variableHref"],
        );
      }
      return;
    }
    default:
      return;
  }
};

/**
 * Validates persisted template content: first against the strict
 * `TemplateDocument` shape, then applying type-scoped allow-lists (variables +
 * blocks) and depth/size caps. Returns the parsed document or a structured
 * error; never throws.
 */
export const validateTemplateContent = (
  content: unknown,
  templateType: TemplateType,
): TemplateContentValidationResult => {
  const parsed = templateDocumentSchema.safeParse(content);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error: {
        message: issue?.message ?? "Invalid template content",
        path: issue?.path
          ? issue.path.filter(
              (segment): segment is string | number =>
                typeof segment !== "symbol",
            )
          : [],
      },
    };
  }

  try {
    const state: WalkState = { nodes: 0 };
    parsed.data.content.forEach((node, index) => {
      validateBlock(node, templateType, ["content", index], 0, state);
    });
    return { success: true, document: parsed.data };
  } catch (error) {
    if (error instanceof ContentValidationFailure) {
      return {
        success: false,
        error: { message: error.message, path: error.path },
      };
    }
    throw error;
  }
};
