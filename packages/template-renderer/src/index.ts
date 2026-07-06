/**
 * `@runsheet/template-renderer` — the single source of truth for the resolved
 * template render model (spec 0037). The API render pipeline produces it; the
 * external public app, the dashboard preview, and the API email serializer all
 * consume it. The root export is model + pure presentation helpers; React lives
 * behind the explicit `@runsheet/template-renderer/react` subpath.
 */
export type * from "./enums";
export {
  type EventHeaderDateInput,
  formatEventHeaderDateLabel,
} from "./event-header";
export {
  type ImagePresentation,
  imagePresentation,
} from "./image-presentation";
export type * from "./model";
export type {
  AssignedItemDisplayGroup,
  ButtonPresentation,
  SupportedBlockNode,
} from "./presentation";
export {
  blockSpacingToGap,
  buttonPresentation,
  calloutPalette,
  isAccentedInlineName,
  isAssignedItemsDetailRow,
  isSupportedNode,
  parseAssignedItemGroups,
  SUPPORTED_NODE_TYPES,
  templateContentStyle,
  templateRootStyle,
} from "./presentation";
