import type {
  AttendeeDetailsDensity,
  ButtonAlignment,
  ButtonStyle,
  ButtonVariant,
  ButtonWidth,
  CalloutTone,
  DynamicBlockKind,
  EventHeaderImagePosition,
  EventHeaderMode,
  EventHeaderObjectFit,
  HeadingLevel,
  ImageAlignment,
  ImageWidthMode,
} from "./enums";

// The resolved, safe, typed template render model (spec 0037). This is the single
// source of truth for the JSON wire contract emitted by the API render pipeline
// (`apps/api/src/modules/briefing/render`) and consumed by every renderer:
// `apps/external` (public briefing page), `apps/dashboard` (preview), and the
// API's own email HTML/text serializer. Producing one shared type here keeps those
// consumers from silently drifting.
//
// What crosses the wire: variables substituted into text, conditionals evaluated
// (hidden subtrees omitted), media resolved to a stable public `{url}` (or
// dropped), and dynamic/smart blocks carrying validated config only (data
// resolution = task 05). No raw HTML; no unresolved refs; no storage keys. Clients
// render typed nodes (never `dangerouslySetInnerHTML`).

export type ResolvedMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "underline" }
  | { type: "link"; href: string };

export type ResolvedTextNode = {
  type: "text";
  text: string;
  marks?: ResolvedMark[];
  /**
   * True when this run came from a resolved `variable` atom (e.g. the
   * attendee's name). The renderer uses it to accent the variable-resolved
   * name inside a heading; outside headings it is ignored. Never a secret.
   */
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
  variant: ButtonVariant | null;
  alignment: ButtonAlignment | null;
  widthMode: ButtonWidth | null;
  accentColor: string | null;
};

export type ResolvedDivider = { type: "divider" };

export type ResolvedImage = {
  type: "image";
  url: string;
  alt: string | null;
  width: number | null;
  widthMode: ImageWidthMode | null;
  alignment: ImageAlignment | null;
};

export type ResolvedEventHeaderBannerImage = {
  url: string;
  alt: string | null;
  objectFit: EventHeaderObjectFit;
  position: EventHeaderImagePosition;
};

export type ResolvedEventHeader = {
  type: "event_header";
  mode: EventHeaderMode;
  title: string;
  date: string | null;
  location: string | null;
  bannerImage: ResolvedEventHeaderBannerImage | null;
  backgroundColor: string;
  textColor: string;
};

export type ResolvedFileDownload = {
  type: "file_download";
  url: string;
  label: string | null;
  name: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
};

export type ResolvedLinkBlock = {
  type: "link_block" | "map_link";
  href: string;
  label: string | null;
};

export type AttendeeDetailRowValueKind = "assigned_items";

/** One row of the attendee_details description list (`<dt>`/`<dd>`). */
export type AttendeeDetailRow = {
  label: string;
  value: string;
  /** Optional renderer hint for values that need richer display than plain text. */
  valueKind?: AttendeeDetailRowValueKind;
};

/** Resolved single-attendee description list (spec 0037, task 05). */
export type ResolvedAttendeeDetails = {
  type: "attendee_details";
  /** Optional author heading rendered above the list (null ⇒ none). */
  heading: string | null;
  /** Row spacing of the rendered list. */
  density: AttendeeDetailsDensity;
  rows: AttendeeDetailRow[];
};

/**
 * A dynamic/smart block with its validated config — the typed placeholder for
 * kinds whose data resolution is not yet implemented (e.g. the order_* blocks).
 * `event_header` and `attendee_details` resolve to their own typed models
 * (above) instead.
 */
export type ResolvedDynamicBlock = {
  type: "dynamic_block";
  kind: DynamicBlockKind;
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
  | ResolvedEventHeader
  | ResolvedFileDownload
  | ResolvedLinkBlock
  | ResolvedAttendeeDetails
  | ResolvedDynamicBlock;

/**
 * The resolved page style — a flat projection of the template's
 * `style_configuration` (spec 0031). The renderer themes the outer page
 * background, the white content box, accents, text, and border/separator colors
 * from these values; the content box stays white regardless of theme.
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
