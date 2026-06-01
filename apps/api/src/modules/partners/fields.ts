import type { PartnerResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toPartnerContactParent } from "./contacts/mapper";

export const partnerFieldResolvers: PartnerResolvers = {
  contacts: async (parent, _args, ctx) => {
    await requireWorkspacePermission(
      ctx,
      parent.workspaceId,
      "partner.contacts.view",
    );
    const rows = await ctx.loaders.contactsByPartnerId.load(parent.id);
    return rows.map(toPartnerContactParent);
  },
};
