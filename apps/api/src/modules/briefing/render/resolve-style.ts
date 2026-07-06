import { parseTemplateStyleConfiguration } from "@runsheet/validation";
import type { TemplateRenderStyle } from "./model";

/**
 * Projects a template's stored `style_configuration` (loose JSON, possibly
 * null) into the flat {@link TemplateRenderStyle} carried on the render model.
 * `parseTemplateStyleConfiguration` fills the neutral defaults for
 * null/invalid input, so this never throws and always yields a complete style.
 * Only presentational colors/metrics cross the wire — never template internals.
 */
export const resolveTemplateRenderStyle = (
  raw: unknown,
): TemplateRenderStyle => {
  const style = parseTemplateStyleConfiguration(raw);
  return {
    pageBackground: style.pageBackground,
    contentBackground: style.contentBackground,
    accentColor: style.accentColor,
    textColor: style.textColor,
    mutedTextColor: style.mutedTextColor,
    borderColor: style.borderColor,
    contentWidth: style.contentWidth,
    cardRadius: style.cardRadius,
    blockSpacing: style.blockSpacing,
  };
};
