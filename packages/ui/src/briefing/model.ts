/**
 * Render model for the external attendee briefing page (spec 0037).
 *
 * This is the **consumer-side mirror** of the resolved model produced by the
 * API (`apps/api/src/modules/briefing/render/model.ts`). Both declarations
 * describe the same JSON wire contract; the API is the producer, this is what
 * `apps/external` and the dashboard preview render. Kept self-contained (no
 * `@runsheet/validation` dependency) so `@runsheet/ui` stays dependency-light.
 *
 * Everything here is already resolved and safe: variables substituted, media
 * minted to time-bounded `{ url, expiresAt }` (never storage keys), conditionals
 * evaluated. The renderer emits typed nodes only — never `dangerouslySetInnerHTML`.
 */

export type BriefingHeadingLevel = 2 | 3;
export type BriefingCalloutTone = "info" | "success" | "warning" | "danger";
export type BriefingButtonStyle = "primary" | "secondary" | "link";
export type BriefingImageWidthMode = "normal" | "full" | "bleed";
export type BriefingImageAlignment = "left" | "center" | "right";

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
  level: BriefingHeadingLevel;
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
  tone: BriefingCalloutTone;
  content: ResolvedBlockNode[];
};

export type ResolvedButton = {
  type: "button" | "email_button";
  label: string;
  style: BriefingButtonStyle;
  href: string | null;
};

export type ResolvedDivider = { type: "divider" };

export type ResolvedImage = {
  type: "image";
  url: string;
  expiresAt: string;
  alt: string | null;
  width: number | null;
  widthMode: BriefingImageWidthMode | null;
  alignment: BriefingImageAlignment | null;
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
export type BriefingStyle = {
  pageBackground: string;
  contentBackground: string;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  contentWidth: number;
  cardRadius: number;
};

export type BriefingModel = {
  type: "doc";
  style: BriefingStyle;
  content: ResolvedBlockNode[];
};
