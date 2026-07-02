import type { CSSProperties } from "react";
import type {
  AttendeeDetailsDensity,
  ButtonAlignment,
  ButtonVariant,
  CalloutTone,
  ResolvedButton,
  ResolvedInlineNode,
} from "./model";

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
  "event_header",
  "attendee_details",
] as const;

const supportedTypes = new Set<string>(SUPPORTED_NODE_TYPES);

export const isSupportedNode = (node: { type: string }): boolean =>
  supportedTypes.has(node.type);

export const borderStyle = { borderColor: "var(--tpl-border)" } as const;

const CALLOUT_PALETTE: Record<
  CalloutTone,
  { background: string; border: string }
> = {
  info: { background: "#EEF0FB", border: "#C9CEF3" },
  success: { background: "#E7F6EF", border: "#B7E2CC" },
  warning: { background: "#FBF1DD", border: "#EFD9A8" },
  danger: { background: "#FBE9E8", border: "#F0C2BE" },
};

export const calloutPalette = (tone: CalloutTone) =>
  CALLOUT_PALETTE[tone] ?? CALLOUT_PALETTE.info;

export const isAccentedInlineName = (
  node: ResolvedInlineNode,
  inHeading: boolean,
): boolean => inHeading && node.variable === true;

const BUTTON_DEFAULT_ACCENT = "var(--tpl-accent)";
const BUTTON_SOFT_BACKGROUND = "#eff1f6";
const BUTTON_SOLID_TEXT = "#FFFFFF";

type ButtonPresentation = {
  alignment: ButtonAlignment;
  full: boolean;
  fill: CSSProperties;
  fillClassName: string;
};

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

export const attendeeDetailsRowPadding = (
  density: AttendeeDetailsDensity,
): string => (density === "compact" ? "py-1" : "py-2");
