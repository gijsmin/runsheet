import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { archivePartnerContactResolver } from "./contacts/mutations/archive-partner-contact";
import { createPartnerContactResolver } from "./contacts/mutations/create-partner-contact";
import { restorePartnerContactResolver } from "./contacts/mutations/restore-partner-contact";
import { setPrimaryPartnerContactResolver } from "./contacts/mutations/set-primary-partner-contact";
import { updatePartnerContactResolver } from "./contacts/mutations/update-partner-contact";
import { partnerFieldResolvers } from "./fields";
import { archivePartnerResolver } from "./mutations/archive-partner";
import { createPartnerResolver } from "./mutations/create-partner";
import { restorePartnerResolver } from "./mutations/restore-partner";
import { updatePartnerResolver } from "./mutations/update-partner";
import { partnerResolver } from "./queries/partner";
import { partnerActivityResolver } from "./queries/partner-activity";
import { partnersResolver } from "./queries/partners";

type PartnerQueryKey = "partners" | "partner" | "partnerActivity";

type PartnerMutationKey =
  | "createPartner"
  | "updatePartner"
  | "archivePartner"
  | "restorePartner"
  | "createPartnerContact"
  | "updatePartnerContact"
  | "archivePartnerContact"
  | "restorePartnerContact"
  | "setPrimaryPartnerContact";

type PartnerTypeKey = "Partner";

export const partnerQueryResolvers = {
  partners: partnersResolver,
  partner: partnerResolver,
  partnerActivity: partnerActivityResolver,
} satisfies Pick<QueryResolvers, PartnerQueryKey>;

export const partnerMutationResolvers = {
  createPartner: createPartnerResolver,
  updatePartner: updatePartnerResolver,
  archivePartner: archivePartnerResolver,
  restorePartner: restorePartnerResolver,
  createPartnerContact: createPartnerContactResolver,
  updatePartnerContact: updatePartnerContactResolver,
  archivePartnerContact: archivePartnerContactResolver,
  restorePartnerContact: restorePartnerContactResolver,
  setPrimaryPartnerContact: setPrimaryPartnerContactResolver,
} satisfies Pick<MutationResolvers, PartnerMutationKey>;

export const partnerTypeResolvers = {
  Partner: partnerFieldResolvers,
} satisfies Pick<Resolvers, PartnerTypeKey>;
