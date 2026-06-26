/**
 * Resolved render model for the external app's template surfaces (spec 0037 —
 * briefing first; order/other surfaces reuse the same resolved-document shape).
 *
 * This is the **consumer-side mirror** of the resolved model produced by the
 * API (`apps/api/src/modules/briefing/render/model.ts`). Both declarations
 * describe the same JSON wire contract; the API is the producer, this is what
 * `apps/external` renders. Kept self-contained (no `@runsheet/validation`
 * dependency) so the renderer stays dependency-light.
 *
 * Everything here is already resolved and safe: variables substituted, media
 * minted to time-bounded `{ url, expiresAt }` (never storage keys), conditionals
 * evaluated. The renderer emits typed nodes only — never `dangerouslySetInnerHTML`.
 */

export type HeadingLevel = 2 | 3;
export type CalloutTone = "info" | "success" | "warning" | "danger";
export type ButtonStyle = "primary" | "secondary" | "link";
export type ImageWidthMode = "normal" | "full" | "bleed";
export type ImageAlignment = "left" | "center" | "right";

export type ResolvedMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "underline" }
  | { type: "link"; href: string };

export type ResolvedTextNode = {
  type: "text";
  text: string;
  marks?: ResolvedMark[];
  /** True for runs that came from a resolved `variable` atom (e.g. the name). */
  variable?: boolean;
};

export type ResolvedInlineNode = ResolvedTextNode;

export type ResolvedParagraph = {
  type: "paragraph";
  content: ResolvedInlineNode[];
};

export type ResolvedHeading = {
  type: "heading";
  level: HeadingLevel;
  content: ResolvedInlineNode[];
};

export type ResolvedListItem = {
  type: "listItem";
  content: ResolvedBlockNode[];
};

export type ResolvedBulletList = {
  type: "bulletList";
  content: ResolvedListItem[];
};

export type ResolvedOrderedList = {
  type: "orderedList";
  content: ResolvedListItem[];
};

export type ResolvedCallout = {
  type: "callout";
  tone: CalloutTone;
  content: ResolvedBlockNode[];
};

export type ResolvedButton = {
  type: "button" | "email_button";
  label: string;
  style: ButtonStyle;
  href: string | null;
};

export type ResolvedDivider = { type: "divider" };

export type ResolvedImage = {
  type: "image";
  url: string;
  expiresAt: string;
  alt: string | null;
  width: number | null;
  widthMode: ImageWidthMode | null;
  alignment: ImageAlignment | null;
};

export type ResolvedFileDownload = {
  type: "file_download";
  url: string;
  expiresAt: string;
  label: string | null;
};

export type ResolvedLinkBlock = {
  type: "link_block" | "map_link";
  href: string;
  label: string | null;
};

/** One row of the attendee_details description list (`<dt>`/`<dd>`). */
export type AttendeeDetailRow = { label: string; value: string };

export type ResolvedAttendeeDetails = {
  type: "attendee_details";
  rows: AttendeeDetailRow[];
};

/** One aggregated assigned-items row (units aggregated to a quantity). */
export type AssignedItemRow = {
  quantity: number;
  name: string;
  note?: string;
  status?: string;
};

/** A date/category group of assigned items ("All event days" = date-less). */
export type AssignedItemGroup = { label: string; items: AssignedItemRow[] };

export type ResolvedAssignedItems = {
  type: "assigned_items";
  groups: AssignedItemGroup[];
};

/**
 * A dynamic/smart block carrying only its validated config — the typed
 * placeholder for kinds whose data resolution is not implemented yet. The
 * renderer skips these defensively (renders nothing).
 *
 * `kind` is intentionally widened to `string` here (the API producer types it
 * as `DynamicBlockKind`) so this mirror stays free of the `@runsheet/validation`
 * dependency; the renderer skips the block regardless of its kind.
 */
export type ResolvedDynamicBlock = {
  type: "dynamic_block";
  kind: string;
  config: Record<string, unknown>;
};

export type ResolvedBlockNode =
  | ResolvedParagraph
  | ResolvedHeading
  | ResolvedBulletList
  | ResolvedOrderedList
  | ResolvedListItem
  | ResolvedCallout
  | ResolvedButton
  | ResolvedDivider
  | ResolvedImage
  | ResolvedFileDownload
  | ResolvedLinkBlock
  | ResolvedAttendeeDetails
  | ResolvedAssignedItems
  | ResolvedDynamicBlock;

/**
 * Resolved page style — a flat projection of the template's `style_configuration`.
 * The renderer themes the outer page background, accents, text, and
 * border/separator colors from these; the content box stays white regardless.
 */
export type TemplateRenderStyle = {
  pageBackground: string;
  contentBackground: string;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  contentWidth: number;
  cardRadius: number;
};

export type TemplateRenderModel = {
  type: "doc";
  style: TemplateRenderStyle;
  content: ResolvedBlockNode[];
};
