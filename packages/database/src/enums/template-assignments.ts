export const assignmentModeValues = ["use_template", "disabled"] as const;
export type AssignmentMode = (typeof assignmentModeValues)[number];
