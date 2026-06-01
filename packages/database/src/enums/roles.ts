export const roleScopeValues = ["workspace", "event"] as const;
export type RoleScope = (typeof roleScopeValues)[number];
