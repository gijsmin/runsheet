import type { ButtonAlignment, ButtonVariant, CalloutTone } from "./enums";
import type {
  AttendeeDetailRow,
  ResolvedButton,
  ResolvedInlineNode,
  TemplateRenderStyle,
} from "./model";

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

const BUTTON_DEFAULT_ACCENT = "var(--primary)";
const BUTTON_SOFT_BACKGROUND = "var(--accent)";
const BUTTON_SOLID_TEXT = "#FFFFFF";

export type ButtonPresentation = {
  alignment: ButtonAlignment;
  full: boolean;
  fill: Record<string, string>;
  variant: ButtonVariant;
  accentColor: string;
  textColor: string;
};

const FILE_TYPE_BY_MIME: Record<string, string> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "DOCX",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "PPTX",
  "application/vnd.oasis.opendocument.text": "ODT",
  "application/vnd.oasis.opendocument.spreadsheet": "ODS",
  "application/vnd.oasis.opendocument.presentation": "ODP",
  "text/calendar": "ICS",
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WEBP",
};

const extensionFromName = (name: string | null | undefined): string | null => {
  if (!name) return null;
  const index = name.lastIndexOf(".");
  if (index <= 0 || index === name.length - 1) return null;
  return name.slice(index + 1).toUpperCase();
};

export const fileTypeLabel = (
  mimeType: string | null | undefined,
  name?: string | null | undefined,
): string => {
  if (mimeType && FILE_TYPE_BY_MIME[mimeType])
    return FILE_TYPE_BY_MIME[mimeType];
  return extensionFromName(name) ?? "FILE";
};

export const formatFileSize = (
  sizeBytes: number | null | undefined,
): string | null => {
  if (typeof sizeBytes !== "number" || !Number.isFinite(sizeBytes)) return null;
  if (sizeBytes < 1000) return `${Math.max(0, sizeBytes)} B`;
  const units = [
    { suffix: "KB", bytes: 1000 },
    { suffix: "MB", bytes: 1000 * 1000 },
    { suffix: "GB", bytes: 1000 * 1000 * 1000 },
  ] as const;
  const unit =
    [...units].reverse().find((candidate) => sizeBytes >= candidate.bytes) ??
    units[0];
  const value = sizeBytes / unit.bytes;
  const formatted =
    value >= 10 || Number.isInteger(value)
      ? Math.round(value).toString()
      : value.toFixed(1);
  return `${formatted} ${unit.suffix}`;
};

export const fileDownloadMetadataLabel = ({
  name,
  mimeType,
  sizeBytes,
}: {
  name?: string | null | undefined;
  mimeType?: string | null | undefined;
  sizeBytes?: number | null | undefined;
}): string => {
  const type = fileTypeLabel(mimeType, name);
  const size = formatFileSize(sizeBytes);
  return [type, size]
    .filter((value): value is string => Boolean(value))
    .join(" · ");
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

/** Maps resolved template style to the runtime CSS variables renderers consume. */
export const templateRootStyle = (style: TemplateRenderStyle) => ({
  background: style.pageBackground,
  color: style.textColor,
  "--background": style.pageBackground,
  "--card": style.contentBackground,
  "--foreground": style.textColor,
  "--primary": style.accentColor,
  "--primary-foreground": BUTTON_SOLID_TEXT,
  "--accent": `color-mix(in srgb, ${style.accentColor} 9%, #fff)`,
  "--accent-foreground": style.accentColor,
  "--muted-foreground": style.mutedTextColor,
  "--border": style.borderColor,
  "--b-text": style.textColor,
  "--b-muted": style.mutedTextColor,
  "--b-mono": "var(--font-mono)",
});

export const templateContentWidthClass = (contentWidth: number): string => {
  if (contentWidth <= 624) return "max-w-xl";
  if (contentWidth <= 832) return "max-w-3xl";
  if (contentWidth <= 960) return "max-w-4xl";
  if (contentWidth <= 1088) return "max-w-5xl";
  return "max-w-6xl";
};

export const templateCardRadiusClass = (cardRadius: number): string => {
  if (cardRadius <= 0) return "md:rounded-none";
  if (cardRadius <= 8) return "md:rounded-lg";
  if (cardRadius <= 12) return "md:rounded-xl";
  if (cardRadius <= 16) return "md:rounded-2xl";
  return "md:rounded-3xl";
};

export const TEMPLATE_BLOCK_GAP_CLASS = "gap-6";
export const TEMPLATE_HEADER_INSET_CLASS = "mb-0 md:mb-6";
export const TEMPLATE_TITLE_CONTENT_GAP_CLASS = "-mt-2";
