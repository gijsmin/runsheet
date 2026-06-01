import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { customFieldFieldResolvers } from "./custom-fields/fields";
import { guestlistFieldResolvers } from "./fields";
import { archiveCustomFieldResolver } from "./mutations/archive-custom-field";
import { archiveGuestlistResolver } from "./mutations/archive-guestlist";
import { createCustomFieldResolver } from "./mutations/create-custom-field";
import { createGuestlistResolver } from "./mutations/create-guestlist";
import { reorderCustomFieldsResolver } from "./mutations/reorder-custom-fields";
import { reorderGuestlistsResolver } from "./mutations/reorder-guestlists";
import { restoreCustomFieldResolver } from "./mutations/restore-custom-field";
import { restoreGuestlistResolver } from "./mutations/restore-guestlist";
import { updateCustomFieldResolver } from "./mutations/update-custom-field";
import { updateGuestlistResolver } from "./mutations/update-guestlist";
import { guestlistResolver } from "./queries/guestlist";
import { guestlistsResolver } from "./queries/guestlists";

type GuestlistQueryKey = "guestlists" | "guestlist";

type GuestlistMutationKey =
  | "createGuestlist"
  | "updateGuestlist"
  | "archiveGuestlist"
  | "restoreGuestlist"
  | "reorderGuestlists"
  | "createCustomField"
  | "updateCustomField"
  | "archiveCustomField"
  | "restoreCustomField"
  | "reorderCustomFields";

type GuestlistTypeKey = "Guestlist" | "CustomField";

export const guestlistQueryResolvers = {
  guestlists: guestlistsResolver,
  guestlist: guestlistResolver,
} satisfies Pick<QueryResolvers, GuestlistQueryKey>;

export const guestlistMutationResolvers = {
  createGuestlist: createGuestlistResolver,
  updateGuestlist: updateGuestlistResolver,
  archiveGuestlist: archiveGuestlistResolver,
  restoreGuestlist: restoreGuestlistResolver,
  reorderGuestlists: reorderGuestlistsResolver,
  createCustomField: createCustomFieldResolver,
  updateCustomField: updateCustomFieldResolver,
  archiveCustomField: archiveCustomFieldResolver,
  restoreCustomField: restoreCustomFieldResolver,
  reorderCustomFields: reorderCustomFieldsResolver,
} satisfies Pick<MutationResolvers, GuestlistMutationKey>;

export const guestlistTypeResolvers = {
  Guestlist: guestlistFieldResolvers,
  CustomField: customFieldFieldResolvers,
} satisfies Pick<Resolvers, GuestlistTypeKey>;
