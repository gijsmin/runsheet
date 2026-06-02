import { z } from "zod";
import { idSchema } from "../primitives";

/** Input for `grantEventMembership`: workspace membership, role, and event ids. */
export const grantEventMembershipInputSchema = z.object({
  workspaceMembershipId: idSchema,
  roleId: idSchema,
  eventId: idSchema,
});

export type GrantEventMembershipInput = z.infer<
  typeof grantEventMembershipInputSchema
>;
