import type { TemplateAssignmentResolvers } from "@generated/resolvers";
import { toGuestlistParent } from "@/modules/guestlists/mapper";
import { toTemplateParent } from "../mapper";

export const templateAssignmentFieldResolvers: TemplateAssignmentResolvers = {
  guestlist: async (parent, _args, ctx) => {
    if (parent.guestlistId === null) return null;
    const guestlist = await ctx.loaders.guestlistById.load(parent.guestlistId);
    return guestlist && guestlist.deletedAt === null
      ? toGuestlistParent(guestlist)
      : null;
  },
  template: async (parent, _args, ctx) => {
    if (parent.templateId === null) return null;
    const template = await ctx.loaders.templateById.load(parent.templateId);
    return template && template.deletedAt === null
      ? toTemplateParent(template)
      : null;
  },
};
