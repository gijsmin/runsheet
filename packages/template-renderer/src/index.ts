/**
 * `@runsheet/template-renderer` — the single source of truth for the resolved
 * template render model (spec 0037). The API render pipeline produces it; the
 * external public app, the dashboard preview, and the API email serializer all
 * consume it. No React, no API/DB logic, no runtime dependencies.
 */
export type * from "./enums";
export {
  type ImagePresentation,
  imagePresentation,
} from "./image-presentation";
export type * from "./model";
