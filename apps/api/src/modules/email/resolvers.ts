import type { MutationResolvers, QueryResolvers } from "@generated/resolvers";
import { updateEmailPreferencesResolver } from "./mutations/update-email-preferences";
import { myEmailPreferencesResolver } from "./queries/my-email-preferences";

export const emailQueryResolvers = {
  myEmailPreferences: myEmailPreferencesResolver,
} satisfies Pick<QueryResolvers, "myEmailPreferences">;

export const emailMutationResolvers = {
  updateEmailPreferences: updateEmailPreferencesResolver,
} satisfies Pick<MutationResolvers, "updateEmailPreferences">;
