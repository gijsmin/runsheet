export const activityActorTypeValues = ["user", "system"] as const;
export type ActivityActorType = (typeof activityActorTypeValues)[number];
