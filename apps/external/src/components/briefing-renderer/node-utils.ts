import type {
  BriefingCalloutTone,
  ResolvedFileDownload,
  ResolvedInlineNode,
} from "./model";

/**
 * Every block-node `type` the renderer has a presentational component for. Any
 * node whose type is absent (e.g. a `dynamic_block` placeholder, or a future
 * kind this client predates) is skipped defensively — never rendered raw.
 */
export const SUPPORTED_BRIEFING_NODE_TYPES = [
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "callout",
  "button",
  "email_button",
  "divider",
  "image",
  "file_download",
  "link_block",
  "map_link",
  "attendee_details",
  "assigned_items",
] as const;

const supportedTypes = new Set<string>(SUPPORTED_BRIEFING_NODE_TYPES);

/** Whether a node kind maps to a component (else it is skipped defensively). */
export const isSupportedBriefingNode = (node: { type: string }): boolean =>
  supportedTypes.has(node.type);

/** Shared inline border color for dividers/separators (themed via --bf-border). */
export const borderStyle = { borderColor: "var(--bf-border)" } as const;

/**
 * The link target for a file-download block: the minted, time-bounded URL from
 * the resolved model. Storage keys never reach the client, so this is the only
 * value the renderer can (and does) point the download `<a>` at.
 */
export const fileDownloadHref = (node: ResolvedFileDownload): string =>
  node.url;

/** Fixed, theme-independent tint per callout tone (lavender info, amber warning). */
export type CalloutPalette = { background: string; border: string };

const CALLOUT_PALETTE: Record<BriefingCalloutTone, CalloutPalette> = {
  info: { background: "#EEF0FB", border: "#C9CEF3" },
  success: { background: "#E7F6EF", border: "#B7E2CC" },
  warning: { background: "#FBF1DD", border: "#EFD9A8" },
  danger: { background: "#FBE9E8", border: "#F0C2BE" },
};

/** Maps a callout tone to its tint; unknown tones fall back to the info tint. */
export const calloutPalette = (tone: BriefingCalloutTone): CalloutPalette =>
  CALLOUT_PALETTE[tone] ?? CALLOUT_PALETTE.info;

/** True when an inline run should render in the accent color inside a heading. */
export const isAccentedInlineName = (
  node: ResolvedInlineNode,
  inHeading: boolean,
): boolean => inHeading && node.variable === true;
