import type { CSSProperties } from "react";
import type {
  AttendeeDetailRow,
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

export type AssignedItemDisplayGroup = {
  label: string;
  items: Array<{ quantity: string; name: string }>;
};

const assignedItemsLabelKey = (label: string): string =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, "");

type AttendeeDetailRowIdentity = {
  label: string;
  valueKind?: AttendeeDetailRow["valueKind"] | undefined;
};

export const isAssignedItemsDetailRow = (
  row: AttendeeDetailRowIdentity,
): boolean =>
  row.valueKind === "assigned_items" ||
  assignedItemsLabelKey(row.label) === "assigneditems";

const ASSIGNED_ITEM_LINE_PATTERN = /^(\d+\s*×)\s+(.+)$/;

export const parseAssignedItemGroups = (
  value: string,
): AssignedItemDisplayGroup[] => {
  const groups: AssignedItemDisplayGroup[] = [];
  for (const chunk of value.split(/\n\s*\n/)) {
    const lines = chunk
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const [label, ...items] = lines;
    if (!label || items.length === 0) continue;
    const parsed = items
      .map((line) => {
        const match = ASSIGNED_ITEM_LINE_PATTERN.exec(line);
        return match ? { quantity: match[1], name: match[2] } : null;
      })
      .filter((item): item is { quantity: string; name: string } =>
        Boolean(item),
      );
    if (parsed.length > 0) groups.push({ label, items: parsed });
  }
  return groups;
};
