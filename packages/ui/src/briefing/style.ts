import type { CSSProperties } from "react";
import type { BriefingStyle } from "./model";

/**
 * Pure style helpers for the briefing renderer. The outer page background and
 * the accent/text/border colors come from the template's `style_configuration`
 * (carried on the model); the content box is a theme-independent light surface.
 */

/** The design's content width (also `DEFAULT_TEMPLATE_STYLE.contentWidth`). */
export const BRIEFING_DEFAULT_CONTENT_WIDTH = 720;

/** Content box width in px — honors the configured width (design default 720). */
export const briefingContentWidth = (style: BriefingStyle): number =>
  style.contentWidth;

/**
 * Inline style for the briefing root element: the configurable outer page
 * background plus the `--bf-*` custom properties consumed by child nodes
 * (accent for the name/links, border for separators, text/muted for copy).
 */
export const briefingRootStyle = (style: BriefingStyle): CSSProperties =>
  ({
    background: style.pageBackground,
    color: style.textColor,
    "--bf-accent": style.accentColor,
    "--bf-text": style.textColor,
    "--bf-muted": style.mutedTextColor,
    "--bf-border": style.borderColor,
  }) as CSSProperties;

/**
 * Inline style for the centered content box. Uses the configured (theme-
 * independent) `contentBackground` — defaults to white — so the card never
 * follows a dark theme. Width/radius/border come from the style config.
 */
export const briefingContentStyle = (style: BriefingStyle): CSSProperties => ({
  background: style.contentBackground,
  maxWidth: `${briefingContentWidth(style)}px`,
  borderRadius: `${style.cardRadius}px`,
  borderColor: style.borderColor,
});
