import type { CSSProperties } from "react";
import type {
  AttendeeDetailsDensity,
  ButtonAlignment,
  ButtonVariant,
  CalloutTone,
  ResolvedButton,
  ResolvedFileDownload,
  ResolvedInlineNode,
} from "./model";

/**
 * Every block-node `type` the renderer has a presentational component for. Any
 * node whose type is absent (e.g. a `dynamic_block` placeholder, or a future
 * kind this client predates) is skipped defensively — never rendered raw.
 */
export const SUPPORTED_NODE_TYPES = [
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

const supportedTypes = new Set<string>(SUPPORTED_NODE_TYPES);

/** Whether a node kind maps to a component (else it is skipped defensively). */
export const isSupportedNode = (node: { type: string }): boolean =>
  supportedTypes.has(node.type);

/** Shared inline border color for dividers/separators (themed via --tpl-border). */
export const borderStyle = { borderColor: "var(--tpl-border)" } as const;

/**
 * The link target for a file-download block: the minted, time-bounded URL from
 * the resolved model. Storage keys never reach the client, so this is the only
 * value the renderer can (and does) point the download `<a>` at.
 */
export const fileDownloadHref = (node: ResolvedFileDownload): string =>
  node.url;

/** Fixed, theme-independent tint per callout tone (lavender info, amber warning). */
export type CalloutPalette = { background: string; border: string };

const CALLOUT_PALETTE: Record<CalloutTone, CalloutPalette> = {
  info: { background: "#EEF0FB", border: "#C9CEF3" },
  success: { background: "#E7F6EF", border: "#B7E2CC" },
  warning: { background: "#FBF1DD", border: "#EFD9A8" },
  danger: { background: "#FBE9E8", border: "#F0C2BE" },
};

/** Maps a callout tone to its tint; unknown tones fall back to the info tint. */
export const calloutPalette = (tone: CalloutTone): CalloutPalette =>
  CALLOUT_PALETTE[tone] ?? CALLOUT_PALETTE.info;

/** True when an inline run should render in the accent color inside a heading. */
export const isAccentedInlineName = (
  node: ResolvedInlineNode,
  inHeading: boolean,
): boolean => inHeading && node.variable === true;

// --- action button presentation -------------------------------------------

/** Default accent for a button with no per-button `accentColor` override. */
const BUTTON_DEFAULT_ACCENT = "var(--tpl-accent)";
/** Soft-variant background (theme-independent), matching email + preview. */
const BUTTON_SOFT_BACKGROUND = "#eff1f6";
/** Solid-variant label color. */
const BUTTON_SOLID_TEXT = "#FFFFFF";

export type ButtonPresentation = {
  alignment: ButtonAlignment;
  /** True ⇒ the button spans the content width; else it hugs its label on ≥sm. */
  full: boolean;
  /** Inline fill (background/border/text color) for the anchor or button. */
  fill: CSSProperties;
  /** Extra classes for the anchor/button (the outline variant adds a border). */
  fillClassName: string;
};

/**
 * Pure presentation decision for an action button — the same rules the API email
 * serializer (`email-output.ts`) and the dashboard preview apply, so the public
 * page matches them: `variant` drives the fill (default `solid`), `accentColor`
 * overrides the template accent, `alignment` positions it (default `left`), and
 * `widthMode: "full"` makes it span the row. `style` is not consulted here — the
 * renderer handles the `link` style separately.
 */
export const buttonPresentation = (
  node: ResolvedButton,
): ButtonPresentation => {
  const variant: ButtonVariant = node.variant ?? "solid";
  const alignment: ButtonAlignment = node.alignment ?? "left";
  const full = node.widthMode === "full";
  const accent = node.accentColor ?? BUTTON_DEFAULT_ACCENT;
  if (variant === "outline") {
    return {
      alignment,
      full,
      fill: { borderColor: accent, color: accent },
      fillClassName: "border bg-transparent",
    };
  }
  if (variant === "soft") {
    return {
      alignment,
      full,
      fill: { backgroundColor: BUTTON_SOFT_BACKGROUND, color: accent },
      fillClassName: "",
    };
  }
  return {
    alignment,
    full,
    fill: { backgroundColor: accent, color: BUTTON_SOLID_TEXT },
    fillClassName: "",
  };
};

// --- attendee details density ---------------------------------------------

/** Row vertical padding for the attendee_details list, keyed by density. */
export const attendeeDetailsRowPadding = (
  density: AttendeeDetailsDensity,
): string => (density === "compact" ? "py-1" : "py-2");
