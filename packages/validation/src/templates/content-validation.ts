import { isBlockAllowedForType } from "./block-registry";
import {
  getConditionFieldEntry,
  getConditionOperatorSpec,
} from "./condition-catalog";
import type { Condition } from "./conditional";
import {
  type BlockNode,
  type InlineNode,
  isSectionBodyKind,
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

/** A callout alert holds only text-structural blocks — no nested callouts,
 *  images, sections, or action blocks. */
const CALLOUT_BODY_KINDS: ReadonlySet<BlockNode["type"]> = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
]);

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

/** Checks a single visibility rule against the type-scoped condition catalog. */
const validateCondition = (
  condition: Condition,
  templateType: TemplateType,
  path: (string | number)[],
): void => {
  const entry = getConditionFieldEntry(
    condition.source,
    condition.field,
    templateType,
  );
  if (!entry) {
    throw new ContentValidationFailure(
      `Condition source "${condition.source}.${condition.field}" is not allowed in ${templateType} templates`,
      path,
    );
  }
  const operatorSpec = getConditionOperatorSpec(entry, condition.operator);
  if (!operatorSpec) {
    throw new ContentValidationFailure(
      `Operator "${condition.operator}" is not allowed for "${condition.source}.${condition.field}"`,
      [...path, "operator"],
    );
  }
  if (!operatorSpec.valueKinds.includes(condition.value.kind)) {
    throw new ContentValidationFailure(
      `Operand "${condition.value.kind}" is not valid for operator "${condition.operator}"`,
      [...path, "value"],
    );
  }
};

const validateBlock = (
  node: BlockNode,
  templateType: TemplateType,
  path: (string | number)[],
  depth: number,
  state: WalkState,
  insideConditional: boolean,
  insideCallout: boolean,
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
  if (
    insideCallout &&
    node.type !== "listItem" &&
    !CALLOUT_BODY_KINDS.has(node.type)
  ) {
    throw new ContentValidationFailure(
      `Block "${node.type}" is not allowed inside a callout`,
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
          insideConditional,
          insideCallout,
        );
      });
      return;
    case "listItem":
      node.content.forEach((child, index) => {
        validateBlock(
          child,
          templateType,
          [...path, "content", index],
          depth + 1,
          state,
          insideConditional,
          insideCallout,
        );
      });
      return;
    case "callout":
      node.content.forEach((child, index) => {
        if (!CALLOUT_BODY_KINDS.has(child.type)) {
          throw new ContentValidationFailure(
            `Block "${child.type}" is not allowed inside a callout`,
            [...path, "content", index],
          );
        }
        validateBlock(
          child,
          templateType,
          [...path, "content", index],
          depth + 1,
          state,
          insideConditional,
          true,
        );
      });
      return;
    case "section": {
      if (depth > 0) {
        throw new ContentValidationFailure("Sections cannot be nested", path);
      }
      node.attrs.visibility?.conditions.forEach((condition, index) => {
        validateCondition(condition, templateType, [
          ...path,
          "attrs",
          "visibility",
          "conditions",
          index,
        ]);
      });
      node.content.forEach((child, index) => {
        if (!isSectionBodyKind(child.type)) {
          throw new ContentValidationFailure(
            `Block "${child.type}" is not allowed inside a section`,
            [...path, "content", index],
          );
        }
        validateBlock(
          child,
          templateType,
          [...path, "content", index],
          depth + 1,
          state,
          insideConditional,
          false,
        );
      });
      return;
    }
    case "conditional_content": {
      if (insideConditional) {
        throw new ContentValidationFailure(
          "Conditional blocks cannot be nested",
          path,
        );
      }
      if (node.content.length === 0) {
        throw new ContentValidationFailure(
          "A conditional block must contain at least one block",
          [...path, "content"],
        );
      }
      node.attrs.conditions.forEach((condition, index) => {
        validateCondition(condition, templateType, [
          ...path,
          "attrs",
          "conditions",
          index,
        ]);
      });
      node.content.forEach((child, index) => {
        validateBlock(
          child,
          templateType,
          [...path, "content", index],
          depth + 1,
          state,
          true,
          insideCallout,
        );
      });
      return;
    }
    case "button":
    case "email_button":
    case "order_button": {
      if (
        (node.type === "email_button" || node.type === "order_button") &&
        (node.attrs.href !== undefined || node.attrs.variableHref !== undefined)
      ) {
        throw new ContentValidationFailure(
          `Block "${node.type}" uses a server-managed action target and cannot store an href`,
          [...path, "attrs"],
        );
      }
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
      validateBlock(
        node,
        templateType,
        ["content", index],
        0,
        state,
        false,
        false,
      );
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
