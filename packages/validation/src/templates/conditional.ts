import { z } from "zod";

/**
 * The `conditional_content` block stores VISIBILITY RULES only — definitions an
 * author writes ("shown when attendee has Parking pass"), never resolved truth.
 * A future renderer consumes these definitions; this package validates their
 * shape and (via `condition-catalog` + `content-validation`) that each rule is
 * allow-listed for the template type. No expressions, no eval, no raw strings.
 */

export const conditionLogicValues = ["all", "any"] as const;
export type ConditionLogic = (typeof conditionLogicValues)[number];

/**
 * Whether a matched rule shows or hides its target. `show` (default) reveals the
 * target to the matching audience; `hide` ("Hide if these match") inverts it —
 * the target is hidden from the matching audience and shown to everyone else.
 */
export const conditionModeValues = ["show", "hide"] as const;
export type ConditionMode = (typeof conditionModeValues)[number];

/** How a condition's operand is typed. Presence operators carry no operand. */
export const conditionValueKinds = [
  "none",
  "text",
  "enum",
  "enumList",
  "id",
  "idList",
] as const;
export type ConditionValueKind = (typeof conditionValueKinds)[number];

export const CONDITIONAL_RULE_VERSION = 1;

/**
 * Discriminated operand so each operator family is typed and validated on its
 * own — assigned-item operators take item id(s), enum operators an option value,
 * custom-field text a string, presence operators nothing.
 */
const conditionValueSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }).strict(),
  z
    .object({ kind: z.literal("text"), text: z.string().min(1).max(512) })
    .strict(),
  z
    .object({ kind: z.literal("enum"), value: z.string().min(1).max(128) })
    .strict(),
  z
    .object({
      kind: z.literal("enumList"),
      values: z.array(z.string().min(1).max(128)).min(1).max(50),
    })
    .strict(),
  z.object({ kind: z.literal("id"), id: z.uuid() }).strict(),
  z
    .object({
      kind: z.literal("idList"),
      ids: z.array(z.uuid()).min(1).max(50),
    })
    .strict(),
]);
export type ConditionValue = z.infer<typeof conditionValueSchema>;

/**
 * One leaf rule. `source`+`field` form a catalog key (mirrors the variable
 * catalog's scope+key); the shape is checked here, the semantics (catalog
 * membership, operator/value compatibility, template-type scope) in
 * `content-validation`.
 */
const conditionSchema = z
  .object({
    source: z.string().min(1).max(64),
    field: z.string().min(1).max(128),
    operator: z.string().min(1).max(64),
    value: conditionValueSchema,
  })
  .strict();
export type Condition = z.infer<typeof conditionSchema>;

/**
 * Block attributes. `version` is an extensibility seam (bump when the rule
 * grammar changes). `mode` is optional; an omitted `mode` means `"show"` (so
 * documents written before the show/hide split stay valid). An empty
 * `conditions` array is structurally valid: with `show` it means "always shown";
 * with `hide` it hides nothing.
 */
export const conditionalAttrsSchema = z
  .object({
    version: z.literal(CONDITIONAL_RULE_VERSION),
    mode: z.enum(conditionModeValues).optional(),
    logic: z.enum(conditionLogicValues),
    conditions: z.array(conditionSchema).max(20),
  })
  .strict();
export type ConditionalAttrs = z.infer<typeof conditionalAttrsSchema>;

/**
 * A section's audience rule is the same shape as a conditional block's attrs
 * (`version`/`mode`/`logic`/`conditions`); an omitted section visibility means
 * "everyone".
 */
export const sectionVisibilitySchema = conditionalAttrsSchema;
export type SectionVisibility = ConditionalAttrs;
