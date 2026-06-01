export const workspaceStartOfWeekValues = ["sunday", "monday"] as const;
export type WorkspaceStartOfWeek = (typeof workspaceStartOfWeekValues)[number];
