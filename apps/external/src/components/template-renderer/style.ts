import type { CSSProperties } from "react";
import type { TemplateRenderStyle } from "./model";

export const templateRootStyle = (style: TemplateRenderStyle): CSSProperties =>
  ({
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
  }) as CSSProperties;

const blockSpacingToGap = (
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

export const templateContentStyle = (
  style: TemplateRenderStyle,
): CSSProperties => ({
  background: style.contentBackground,
  maxWidth: `${style.contentWidth}px`,
  borderColor: style.borderColor,
});
