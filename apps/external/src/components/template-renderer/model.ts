/**
 * The external app's resolved render model — re-exported from the shared
 * `@runsheet/template-renderer` package, the single source of truth produced
 * by the API render pipeline and consumed by `apps/external`, the dashboard
 * preview, and the API email serializer. A thin re-export keeps the existing
 * `./model` import paths and the `template-renderer/index.ts` public surface
 * stable while removing the duplicate definition.
 *
 * Everything here is already resolved and safe: variables substituted, media
 * minted to time-bounded `{ url, expiresAt }` (never storage keys), conditionals
 * evaluated. The renderer emits typed nodes only — never `dangerouslySetInnerHTML`.
 * The package carries no runtime dependency on `@runsheet/validation`, so the
 * renderer stays dependency-light.
 */
export type * from "@runsheet/template-renderer";
