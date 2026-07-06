import type { BlockSpacing } from "../enums";

export type TemplateRendererSurface = "page" | "dialog";

export type RenderBlockContext = {
  blockSpacing?: BlockSpacing;
  compactText?: boolean;
  mutedText?: boolean;
};
