import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { userFieldResolvers } from "./fields";
import { updateMeResolver } from "./mutations/update-me";
import { meResolver } from "./queries/me";

export const userQueryResolvers = {
  me: meResolver,
} satisfies Pick<QueryResolvers, "me">;

export const userMutationResolvers = {
  updateMe: updateMeResolver,
} satisfies Pick<MutationResolvers, "updateMe">;

export const userTypeResolvers = {
  User: userFieldResolvers,
} satisfies Pick<Resolvers, "User">;
