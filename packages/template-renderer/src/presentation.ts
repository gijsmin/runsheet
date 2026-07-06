import type { ButtonAlignment, ButtonVariant, CalloutTone } from "./enums";
import type {
  AttendeeDetailRow,
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedInlineNode,
  TemplateRenderStyle,
} from "./model";

export type SupportedBlockNode = Exclude<
  ResolvedBlockNode,
  { type: "dynamic_block" }
>;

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
] as const satisfies readonly SupportedBlockNode["type"][];

const supportedTypes = new Set<string>(SUPPORTED_NODE_TYPES);

/** True when a resolved block has a concrete renderer branch. */
export const isSupportedNode = (
  node: ResolvedBlockNode,
): node is SupportedBlockNode => supportedTypes.has(node.type);

const CALLOUT_PALETTE: Record<
  CalloutTone,
  { background: string; border: string; icon: string }
> = {
  info: { background: "#EEF0FB", border: "#C9CEF3", icon: "#5B5BD6" },
  success: { background: "#E7F6EF", border: "#B7E2CC", icon: "#15824B" },
  warning: { background: "#FBF1DD", border: "#EFD9A8", icon: "#B86E00" },
  danger: { background: "#FBE9E8", border: "#F0C2BE", icon: "#C8362D" },
};

/** Returns the visual tint pair for a callout tone. */
export const calloutPalette = (tone: CalloutTone) =>
  CALLOUT_PALETTE[tone] ?? CALLOUT_PALETTE.info;

/** True when a resolved variable should receive accent styling in headings. */
export const isAccentedInlineName = (
  node: ResolvedInlineNode,
  inHeading: boolean,
): boolean => inHeading && node.variable === true;

const BUTTON_DEFAULT_ACCENT = "var(--tpl-accent)";
const BUTTON_SOFT_BACKGROUND = "#eff1f6";
const BUTTON_SOLID_TEXT = "#FFFFFF";

export type ButtonPresentation = {
  alignment: ButtonAlignment;
  full: boolean;
  fill: Record<string, string>;
  variant: ButtonVariant;
  accentColor: string;
  textColor: string;
};

/** Resolves button variant, alignment, width, and color presentation. */
export const buttonPresentation = (
  node: ResolvedButton,
  defaultAccent = BUTTON_DEFAULT_ACCENT,
): ButtonPresentation => {
  const variant: ButtonVariant = node.variant ?? "solid";
  const alignment: ButtonAlignment = node.alignment ?? "left";
  const full = node.widthMode === "full";
  const accentColor = node.accentColor ?? defaultAccent;
  if (variant === "outline") {
    return {
      alignment,
      full,
      fill: { borderColor: accentColor, color: accentColor },
      variant,
      accentColor,
      textColor: accentColor,
    };
  }
  if (variant === "soft") {
    return {
      alignment,
      full,
      fill: { backgroundColor: BUTTON_SOFT_BACKGROUND, color: accentColor },
      variant,
      accentColor,
      textColor: accentColor,
    };
  }
  return {
    alignment,
    full,
    fill: { backgroundColor: accentColor, color: BUTTON_SOLID_TEXT },
    variant,
    accentColor,
    textColor: BUTTON_SOLID_TEXT,
  };
};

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

/** Detects the attendee-details row that needs grouped assigned-item rendering. */
export const isAssignedItemsDetailRow = (
  row: AttendeeDetailRowIdentity,
): boolean =>
  row.valueKind === "assigned_items" ||
  assignedItemsLabelKey(row.label) === "assigneditems";

const ASSIGNED_ITEM_LINE_PATTERN = /^(\d+\s*×)\s+(.+)$/;

/** Parses grouped assigned-item text into renderable date buckets. */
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

/** Converts template block-spacing setting to a pixel gap. */
export const blockSpacingToGap = (
  value: TemplateRenderStyle["blockSpacing"],
): number => {
  switch (value) {
    case "compact":
      return 16;
    case "spacious":
      return 36;
    default:
      return 24;
  }
};

/** Maps resolved template style to the runtime CSS variables renderers consume. */
export const templateRootStyle = (style: TemplateRenderStyle) => ({
  background: style.pageBackground,
  color: style.textColor,
  "--tpl-page": style.pageBackground,
  "--tpl-content": style.contentBackground,
  "--tpl-accent": style.accentColor,
  "--tpl-text": style.textColor,
  "--tpl-muted": style.mutedTextColor,
  "--tpl-faint": "color-mix(in srgb, var(--tpl-muted) 72%, #fff)",
  "--tpl-border": style.borderColor,
  "--tpl-radius": `${style.cardRadius}px`,
  "--tpl-block-gap": `${blockSpacingToGap(style.blockSpacing)}px`,
  "--tpl-width": `${style.contentWidth}px`,
});

/** Maps resolved template style to content-card inline properties. */
export const templateContentStyle = (style: TemplateRenderStyle) => ({
  background: style.contentBackground,
  maxWidth: `${style.contentWidth}px`,
  borderColor: style.borderColor,
});
