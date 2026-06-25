import type {
  ButtonStyle,
  CalloutTone,
  DynamicBlockKind,
  HeadingLevel,
  ImageAlignment,
  ImageWidthMode,
} from "@runsheet/validation";

// The resolved, safe, typed briefing render model (spec 0037). What crosses the
// wire: variables substituted into text, conditionals evaluated (hidden subtrees
// omitted), media resolved to time-bounded `{url, expiresAt}` (or dropped), and
// dynamic/smart blocks carrying validated config only (data resolution = task
// 05). No raw HTML; no unresolved refs; no storage keys. The client renders
// typed nodes (never `dangerouslySetInnerHTML`).

export type ResolvedMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "underline" }
  | { type: "link"; href: string };

export type ResolvedTextNode = {
  type: "text";
  text: string;
  marks?: ResolvedMark[];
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

/**
 * A dynamic/smart block with its validated config. Phase 2 emits the typed
 * placeholder; task 05 fills in the resolved read-only data per kind.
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
  | ResolvedFileDownload
  | ResolvedLinkBlock
  | ResolvedDynamicBlock;

export type BriefingModel = {
  type: "doc";
  content: ResolvedBlockNode[];
};
