/**
 * The dashboard preview's resolved render model — re-exported (under the preview's
 * historical type names) from the shared `@runsheet/template-renderer`
 * package, the single source of truth produced by the API render pipeline. The
 * preview query returns the model through the JSON scalar; this thin re-export
 * keeps the preview renderer's import names stable while removing the duplicate
 * definition so it can no longer drift from the API/external/email renderers.
 */
export type {
  AssignedItemGroup,
  AssignedItemRow,
  AttendeeDetailRow,
  ResolvedBlockNode as RenderedBlock,
  ResolvedListItem as RenderedListItem,
  ResolvedMark as RenderedMark,
  ResolvedTextNode as RenderedText,
  TemplateRenderModel,
  TemplateRenderStyle as RenderedStyle,
} from "@runsheet/template-renderer";
