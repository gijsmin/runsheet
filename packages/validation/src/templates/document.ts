import { z } from "zod";
import {
  attendeeDetailsConfigSchema,
  type DynamicBlockKind,
  deadlineNoticeConfigSchema,
  eventHeaderConfigSchema,
  orderDeadlineConfigSchema,
  orderItemsTableConfigSchema,
  orderSummaryConfigSchema,
  partnerInstructionsConfigSchema,
} from "./block-configs";
import { type ConditionalAttrs, conditionalAttrsSchema } from "./conditional";
import { isSafeHref } from "./safe-url";

/**
 * The persisted template content contract. The dashboard editor uses Tiptap as
 * an implementation detail but never persists raw Tiptap JSON — every save is
 * narrowed to this strict `TemplateDocument` shape and re-validated server-side.
 *
 * `variable` atoms and media nodes store references only (`scope`/`key`,
 * `fileId`) — never resolved values, URLs, or storage keys.
 */

export const TEMPLATE_DOCUMENT_VERSION = 1;

export const calloutToneValues = [
  "info",
  "success",
  "warning",
  "danger",
] as const;
export type CalloutTone = (typeof calloutToneValues)[number];

export const headingLevelValues = [2, 3] as const;
export type HeadingLevel = (typeof headingLevelValues)[number];

export const buttonStyleValues = ["primary", "secondary", "link"] as const;
export type ButtonStyle = (typeof buttonStyleValues)[number];
// Author-facing presentation of an action button (attendee email confirmation
// button, …). Optional — absent ⇒ the renderer's defaults (solid / left / auto /
// template accent), preserving older buttons unchanged.
export const buttonVariantValues = ["solid", "soft", "outline"] as const;
export type ButtonVariant = (typeof buttonVariantValues)[number];
export const buttonAlignmentValues = ["left", "center", "right"] as const;
export type ButtonAlignment = (typeof buttonAlignmentValues)[number];
export const buttonWidthValues = ["auto", "full"] as const;
export type ButtonWidth = (typeof buttonWidthValues)[number];

/** Static button blocks share one attrs shape (generic / email / order). */
export const staticButtonKinds = [
  "button",
  "email_button",
  "order_button",
] as const;
export type StaticButtonKind = (typeof staticButtonKinds)[number];

// ---------------------------------------------------------------------------
// Marks + inline nodes
// ---------------------------------------------------------------------------

export type Mark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "underline" }
  | { type: "link"; attrs: { href: string } };

export type VariableReference = { scope: string; key: string };

export type TextNode = {
  type: "text";
  text: string;
  marks?: Mark[] | undefined;
};
// Variables are inline atoms and intentionally do not support marks (no `marks`
// field). Supporting linked variables would require schema, serializer, and
// renderer changes.
export type VariableNode = { type: "variable"; attrs: VariableReference };
export type InlineNode = TextNode | VariableNode;

const hrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(isSafeHref, { message: "URL scheme is not allowed" });

const markSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }).strict(),
  z.object({ type: z.literal("italic") }).strict(),
  z.object({ type: z.literal("underline") }).strict(),
  z
    .object({
      type: z.literal("link"),
      attrs: z.object({ href: hrefSchema }).strict(),
    })
    .strict(),
]);

const variableReferenceSchema = z
  .object({ scope: z.string().min(1).max(64), key: z.string().min(1).max(128) })
  .strict();

const textNodeSchema = z
  .object({
    type: z.literal("text"),
    text: z.string().max(10000),
    marks: z.array(markSchema).max(8).optional(),
  })
  .strict();

const variableNodeSchema = z
  .object({ type: z.literal("variable"), attrs: variableReferenceSchema })
  .strict();

const inlineNodeSchema = z.discriminatedUnion("type", [
  textNodeSchema,
  variableNodeSchema,
]);

// ---------------------------------------------------------------------------
// Block nodes
// ---------------------------------------------------------------------------

export type ParagraphNode = {
  type: "paragraph";
  content?: InlineNode[] | undefined;
};
export type HeadingNode = {
  type: "heading";
  attrs: { level: HeadingLevel };
  content?: InlineNode[] | undefined;
};
export type ListItemNode = { type: "listItem"; content: BlockNode[] };
export type BulletListNode = { type: "bulletList"; content: ListItemNode[] };
export type OrderedListNode = { type: "orderedList"; content: ListItemNode[] };
export type CalloutNode = {
  type: "callout";
  attrs: { tone: CalloutTone };
  content: BlockNode[];
};
export type ButtonNode = {
  type: StaticButtonKind;
  attrs: {
    label: string;
    style: ButtonStyle;
    href?: string | undefined;
    variableHref?: VariableReference | undefined;
    variant?: ButtonVariant | undefined;
    alignment?: ButtonAlignment | undefined;
    widthMode?: ButtonWidth | undefined;
    accentColor?: string | undefined;
  };
};
export type DividerNode = { type: "divider" };
export type ImageNode = {
  type: "image";
  attrs: {
    fileId: string;
    /** Original upload filename, for the editor's filename chip. */
    filename?: string | undefined;
    alt?: string | undefined;
    width?: number | undefined;
    widthMode?: ImageWidthMode | undefined;
    alignment?: ImageAlignment | undefined;
  };
};
export type FileDownloadNode = {
  type: "file_download";
  attrs: { fileId: string; label?: string | undefined };
};
export type MapLinkNode = {
  type: "map_link";
  attrs: { href: string; label?: string | undefined };
};
type LinkBlockNode = {
  type: "link_block";
  attrs: { href: string; label?: string | undefined };
};
export type DynamicBlockNode = {
  type: DynamicBlockKind;
  /**
   * Loose at the document-type level because each `DynamicBlockKind` carries its
   * own config shape; `validateTemplateContent` re-narrows it strictly per kind
   * (block-configs) before persistence, so no unknown keys reach storage.
   */
  attrs: Record<string, unknown>;
};
/** Container block whose children render only when its rules match at render
 *  time (rules stored as definitions; never resolved here). Legacy: retained for
 *  compatibility but no longer inserted by the editor — visibility now lives on
 *  the `section`. */
export type ConditionalContentNode = {
  type: "conditional_content";
  attrs: ConditionalAttrs;
  content: BlockNode[];
};
/** The editable unit: a titled, individually-visible container of content blocks
 *  (the block-card editor's "Rich text section"). `title` is retained even when
 *  `showTitle` is false; an omitted `visibility` means "everyone". Top-level only
 *  (never nested); allowed in `briefing_page` / `attendee_email`. */
export type SectionNode = {
  type: "section";
  attrs: {
    title?: string | undefined;
    showTitle: boolean;
    visibility?: ConditionalAttrs | undefined;
  };
  content: BlockNode[];
};

export type BlockNode =
  | ParagraphNode
  | HeadingNode
  | BulletListNode
  | OrderedListNode
  | ListItemNode
  | CalloutNode
  | ButtonNode
  | DividerNode
  | ImageNode
  | FileDownloadNode
  | MapLinkNode
  | LinkBlockNode
  | DynamicBlockNode
  | ConditionalContentNode
  | SectionNode;

export type TemplateDocument = {
  type: "doc";
  version: typeof TEMPLATE_DOCUMENT_VERSION;
  content: BlockNode[];
};

const lazyBlockArray = z.array(
  z.lazy((): z.ZodType<BlockNode> => blockNodeSchema),
);

const paragraphSchema = z
  .object({
    type: z.literal("paragraph"),
    content: z.array(inlineNodeSchema).optional(),
  })
  .strict();

const headingSchema = z
  .object({
    type: z.literal("heading"),
    attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]) }).strict(),
    content: z.array(inlineNodeSchema).optional(),
  })
  .strict();

const listItemSchema = z
  .object({ type: z.literal("listItem"), content: lazyBlockArray })
  .strict();

const bulletListSchema = z
  .object({ type: z.literal("bulletList"), content: z.array(listItemSchema) })
  .strict();

const orderedListSchema = z
  .object({ type: z.literal("orderedList"), content: z.array(listItemSchema) })
  .strict();

const calloutSchema = z
  .object({
    type: z.literal("callout"),
    attrs: z.object({ tone: z.enum(calloutToneValues) }).strict(),
    content: lazyBlockArray,
  })
  .strict();

const conditionalContentSchema = z
  .object({
    type: z.literal("conditional_content"),
    attrs: conditionalAttrsSchema,
    content: lazyBlockArray,
  })
  .strict();

const sectionSchema = z
  .object({
    type: z.literal("section"),
    attrs: z
      .object({
        title: z.string().trim().max(200).optional(),
        showTitle: z.boolean(),
        visibility: conditionalAttrsSchema.optional(),
      })
      .strict(),
    content: lazyBlockArray,
  })
  .strict();

const buttonAccentColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "color must be a #RRGGBB hex color");

const buttonAttrsSchema = z
  .object({
    label: z.string().trim().min(1).max(120),
    style: z.enum(buttonStyleValues),
    href: hrefSchema.optional(),
    variableHref: variableReferenceSchema.optional(),
    variant: z.enum(buttonVariantValues).optional(),
    alignment: z.enum(buttonAlignmentValues).optional(),
    widthMode: z.enum(buttonWidthValues).optional(),
    accentColor: buttonAccentColorSchema.optional(),
  })
  .strict()
  // A button's destination is either a static URL or a variable reference, never
  // both — the future renderer would otherwise have no defined precedence.
  .refine(
    (attrs) => attrs.href === undefined || attrs.variableHref === undefined,
    {
      message: "A button cannot set both a static and a variable destination.",
      path: ["variableHref"],
    },
  );

const buttonSchema = z
  .object({ type: z.literal("button"), attrs: buttonAttrsSchema })
  .strict();
const emailButtonSchema = z
  .object({ type: z.literal("email_button"), attrs: buttonAttrsSchema })
  .strict();
const orderButtonSchema = z
  .object({ type: z.literal("order_button"), attrs: buttonAttrsSchema })
  .strict();

const dividerSchema = z.object({ type: z.literal("divider") }).strict();

export const imageWidthModeValues = ["normal", "full", "bleed"] as const;
export type ImageWidthMode = (typeof imageWidthModeValues)[number];
export const imageAlignmentValues = ["left", "center", "right"] as const;
export type ImageAlignment = (typeof imageAlignmentValues)[number];

const imageSchema = z
  .object({
    type: z.literal("image"),
    attrs: z
      .object({
        fileId: z.uuid(),
        filename: z.string().max(255).optional(),
        alt: z.string().max(500).optional(),
        width: z.number().int().min(40).max(2000).optional(),
        widthMode: z.enum(imageWidthModeValues).optional(),
        alignment: z.enum(imageAlignmentValues).optional(),
      })
      .strict(),
  })
  .strict();

const fileDownloadSchema = z
  .object({
    type: z.literal("file_download"),
    attrs: z
      .object({ fileId: z.uuid(), label: z.string().max(160).optional() })
      .strict(),
  })
  .strict();

const mapLinkSchema = z
  .object({
    type: z.literal("map_link"),
    attrs: z
      .object({ href: hrefSchema, label: z.string().max(160).optional() })
      .strict(),
  })
  .strict();

const linkBlockSchema = z
  .object({
    type: z.literal("link_block"),
    attrs: z
      .object({ href: hrefSchema, label: z.string().max(160).optional() })
      .strict(),
  })
  .strict();

const dynamicBlock = <K extends DynamicBlockKind, A extends z.ZodTypeAny>(
  kind: K,
  attrs: A,
) => z.object({ type: z.literal(kind), attrs }).strict();

const eventHeaderSchema = dynamicBlock("event_header", eventHeaderConfigSchema);
const attendeeDetailsSchema = dynamicBlock(
  "attendee_details",
  attendeeDetailsConfigSchema,
);
const orderSummarySchema = dynamicBlock(
  "order_summary",
  orderSummaryConfigSchema,
);
const orderItemsTableSchema = dynamicBlock(
  "order_items_table",
  orderItemsTableConfigSchema,
);
const orderDeadlineSchema = dynamicBlock(
  "order_deadline",
  orderDeadlineConfigSchema,
);
const partnerInstructionsSchema = dynamicBlock(
  "partner_instructions",
  partnerInstructionsConfigSchema,
);
const deadlineNoticeSchema = dynamicBlock(
  "deadline_notice",
  deadlineNoticeConfigSchema,
);

const blockNodeSchema: z.ZodType<BlockNode> = z.discriminatedUnion("type", [
  paragraphSchema,
  headingSchema,
  bulletListSchema,
  orderedListSchema,
  listItemSchema,
  calloutSchema,
  conditionalContentSchema,
  sectionSchema,
  buttonSchema,
  emailButtonSchema,
  orderButtonSchema,
  dividerSchema,
  imageSchema,
  fileDownloadSchema,
  mapLinkSchema,
  linkBlockSchema,
  eventHeaderSchema,
  attendeeDetailsSchema,
  orderSummarySchema,
  orderItemsTableSchema,
  orderDeadlineSchema,
  partnerInstructionsSchema,
  deadlineNoticeSchema,
]);

/**
 * The block kinds allowed inside a `section` body — a single rich-text region:
 * text-structural blocks (paragraph / heading / lists), inline media
 * (`image`, `file_download`), and callout alerts embedded in the section's rich
 * text, and inline divider lines. Other editable blocks (button, …) live at top
 * level beside sections; `listItem` is validated within its list.
 */
const SECTION_BODY_KINDS: ReadonlySet<BlockNode["type"]> = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "divider",
  "image",
  "file_download",
  "callout",
]);

/**
 * Whether a block kind may appear directly inside a `section` body. Shared by
 * content validation and the normalizer so the rule has one source of truth.
 */
export const isSectionBodyKind = (kind: BlockNode["type"]): boolean =>
  SECTION_BODY_KINDS.has(kind);

export const templateDocumentSchema: z.ZodType<TemplateDocument> = z
  .object({
    type: z.literal("doc"),
    version: z.literal(TEMPLATE_DOCUMENT_VERSION),
    content: z.array(blockNodeSchema).max(500),
  })
  .strict();

/** Minimal valid document (a single empty paragraph). */
export const emptyTemplateDocument = (): TemplateDocument => ({
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content: [{ type: "paragraph" }],
});

// The two sets below must stay in sync with the kinds in block-registry.ts.
/**
 * Block kinds removed from the schema. A persisted document that still contains
 * one would otherwise fail the strict parse wholesale (and collapse to the empty
 * fallback); stripping them at the `unknown` JSON boundary lets the remaining
 * valid content survive.
 */
const REMOVED_BLOCK_KINDS: ReadonlySet<string> = new Set([
  "attendee_table",
  "credential_summary",
  "confirmation_details",
  "link_block",
]);

const SERVER_MANAGED_ACTION_BLOCK_KINDS: ReadonlySet<string> = new Set([
  "email_button",
  "order_button",
]);

const ATTENDEE_DETAILS_ATTR_KEYS: ReadonlySet<string> = new Set([
  "heading",
  "fields",
  "showWhenEmpty",
]);

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const stripLegacyActionTarget = (
  node: Record<string, unknown>,
): Record<string, unknown> => {
  if (
    typeof node.type !== "string" ||
    !SERVER_MANAGED_ACTION_BLOCK_KINDS.has(node.type) ||
    !isPlainRecord(node.attrs)
  ) {
    return node;
  }
  const { href: _href, variableHref: _variableHref, ...attrs } = node.attrs;
  return { ...node, attrs };
};

const stripUnknownAttendeeDetailsAttrs = (
  node: Record<string, unknown>,
): Record<string, unknown> => {
  if (node.type !== "attendee_details" || !isPlainRecord(node.attrs)) {
    return node;
  }

  let changed = false;
  const attrs: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node.attrs)) {
    if (ATTENDEE_DETAILS_ATTR_KEYS.has(key)) {
      attrs[key] = value;
    } else {
      changed = true;
    }
  }

  return changed ? { ...node, attrs } : node;
};

const stripRemovedFromNodes = (nodes: readonly unknown[]): unknown[] =>
  nodes
    .filter(
      (node) =>
        !(
          isPlainRecord(node) &&
          typeof node.type === "string" &&
          REMOVED_BLOCK_KINDS.has(node.type)
        ),
    )
    .map((node) => {
      if (!isPlainRecord(node)) return node;
      const stripped = stripUnknownAttendeeDetailsAttrs(
        stripLegacyActionTarget(node),
      );
      return Array.isArray(stripped.content)
        ? { ...stripped, content: stripRemovedFromNodes(stripped.content) }
        : stripped;
    });

/**
 * Drops removed block kinds and legacy hybrid action targets from a raw
 * (unparsed) template document, recursing into block containers. Returns the
 * value unchanged when it is not a document shape. Pure — used by
 * {@link parseTemplateDocument} so older persisted documents migrate gracefully
 * on load.
 */
export const stripRemovedBlockKinds = (value: unknown): unknown => {
  if (!isPlainRecord(value) || !Array.isArray(value.content)) return value;
  return { ...value, content: stripRemovedFromNodes(value.content) };
};

/**
 * Tolerant narrowing at the `unknown` JSON boundary: returns the parsed
 * document when valid, otherwise a minimal empty document. Never throws.
 * Removed block kinds are stripped first so a stale persisted document keeps
 * its remaining valid content instead of collapsing to the empty fallback.
 */
export const parseTemplateDocument = (value: unknown): TemplateDocument => {
  const result = templateDocumentSchema.safeParse(
    stripRemovedBlockKinds(value),
  );
  return result.success ? result.data : emptyTemplateDocument();
};
