import type { CustomFieldResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toGuestlistParent } from "../mapper";

export const customFieldFieldResolvers: CustomFieldResolvers = {
  guestlist: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.guestlistById.load(parent.guestlistId),
      "Guestlist could not be resolved",
    ).then(toGuestlistParent),
};
