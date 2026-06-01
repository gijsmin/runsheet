/**
 * Re-exports the canonical reserved-slug list from `@runsheet/validation`.
 * The dashboard imports from `@runsheet/validation` directly; API modules
 * use this folder-scoped shim per CLAUDE.md §10.
 */
export { isReservedWorkspaceSlug } from "@runsheet/validation";
