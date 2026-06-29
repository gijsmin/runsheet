/**
 * `@runsheet/template-renderer` — the single source of truth for the resolved
 * template render model (spec 0037). The API render pipeline produces it; the
 * external public app, the dashboard preview, and the API email serializer all
 * consume it. Types only — no React, no API/DB logic, no runtime dependencies.
 */
export type * from "./enums";
export type * from "./model";
