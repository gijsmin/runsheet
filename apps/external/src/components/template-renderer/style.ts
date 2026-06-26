import type { CSSProperties } from "react";
import type { TemplateRenderStyle } from "./model";

/**
 * Pure style helpers for the template renderer. The outer page background and
 * the accent/text/border colors come from the template's `style_configuration`
 * (carried on the model); the content box is a theme-independent light surface.
 */

/** The design's content width (also `DEFAULT_TEMPLATE_STYLE.contentWidth`). */
export const TEMPLATE_DEFAULT_CONTENT_WIDTH = 720;

/** Content box width in px — honors the configured width (design default 720). */
export const templateContentWidth = (style: TemplateRenderStyle): number =>
  style.contentWidth;

/**
 * Inline style for the render root element: the configurable outer page
 * background plus the `--tpl-*` custom properties consumed by child nodes
 * (accent for the name/links, border for separators, text/muted for copy).
 */
export const templateRootStyle = (style: TemplateRenderStyle): CSSProperties =>
  ({
    background: style.pageBackground,
    color: style.textColor,
    "--tpl-accent": style.accentColor,
    "--tpl-text": style.textColor,
    "--tpl-muted": style.mutedTextColor,
    "--tpl-border": style.borderColor,
    "--tpl-radius": `${style.cardRadius}px`,
  }) as CSSProperties;

/**
 * Inline style for the centered content box. Uses the configured (theme-
 * independent) `contentBackground` — defaults to white — so the card never
 * follows a dark theme. Width/border color come from the style config; the
 * corner radius is applied responsively via the `--tpl-radius` custom property
 * (set in {@link templateRootStyle}) so the card can go full-bleed on mobile.
 */
export const templateContentStyle = (
  style: TemplateRenderStyle,
): CSSProperties => ({
  background: style.contentBackground,
  maxWidth: `${templateContentWidth(style)}px`,
  borderColor: style.borderColor,
});
