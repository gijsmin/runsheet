/**
 * Default measurements for DataTable virtualization. Kept here so consuming
 * surfaces (and the virtualizer wiring) share one source of truth instead of
 * sprinkling magic numbers. Heights are estimates only — the virtualizer
 * measures real DOM when a layout exists. The 36px row matches the v2.5
 * operator-app density (see `packages/ui/CLAUDE.md`).
 */

/** Estimated rendered height of a single data row, in pixels (v2.5 §7: 36px). */
export const DEFAULT_ESTIMATE_ROW_HEIGHT = 36;

/** Estimated rendered height of a group header, in pixels (Task 09b). */
export const DEFAULT_ESTIMATE_GROUP_HEADER_HEIGHT = 44;

/** Rows rendered beyond the visible window on each side. */
export const DEFAULT_VIRTUALIZATION_OVERSCAN = 8;

/**
 * How many flattened items from the end of the loaded range trigger the
 * "approaching end" load-more signal. Consumers own the actual fetch.
 */
export const DEFAULT_LOAD_MORE_THRESHOLD = 8;
