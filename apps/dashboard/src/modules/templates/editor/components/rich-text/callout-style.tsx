import type { TranslationKey } from "@runsheet/i18n";
import { calloutPalette } from "@runsheet/template-renderer";
import type { CalloutTone } from "@runsheet/validation";
import {
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  type LucideIcon,
  TriangleAlertIcon,
} from "lucide-react";

export const CALLOUT_TONES = [
  "info",
  "success",
  "warning",
  "danger",
] as const satisfies readonly CalloutTone[];

export const CALLOUT_TONE_LABEL_KEYS: Record<CalloutTone, TranslationKey> = {
  info: "templates.editor.callout.info",
  success: "templates.editor.callout.success",
  warning: "templates.editor.callout.warning",
  danger: "templates.editor.callout.danger",
};

export const CALLOUT_ICONS: Record<CalloutTone, LucideIcon> = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleXIcon,
};

export const readCalloutTone = (value: unknown): CalloutTone =>
  CALLOUT_TONES.includes(value as CalloutTone)
    ? (value as CalloutTone)
    : "info";

export const calloutStyle = (tone: CalloutTone) => {
  const palette = calloutPalette(tone);
  return {
    backgroundColor: palette.background,
    borderColor: palette.border,
    color: palette.icon,
  };
};
