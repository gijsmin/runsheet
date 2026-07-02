import type { CSSProperties } from "react";
import type { TemplateRenderStyle } from "./model";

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

export const templateContentStyle = (
  style: TemplateRenderStyle,
): CSSProperties => ({
  background: style.contentBackground,
  maxWidth: `${style.contentWidth}px`,
  borderColor: style.borderColor,
});
