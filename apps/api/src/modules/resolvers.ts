import type { Resolvers } from "@generated/resolvers";
import {
  activityQueryResolvers,
  activityTypeResolvers,
} from "./activity/module";
import {
  attendeeMutationResolvers,
  attendeeQueryResolvers,
  attendeeTypeResolvers,
} from "./attendees/module";
import { authMutationResolvers, authQueryResolvers } from "./auth/module";
import {
  billingMutationResolvers,
  billingQueryResolvers,
} from "./billing/module";
import { emailMutationResolvers, emailQueryResolvers } from "./email/module";
import {
  eventMutationResolvers,
  eventQueryResolvers,
  eventTypeResolvers,
} from "./events/module";
import {
  fileMutationResolvers,
  fileQueryResolvers,
  fileTypeResolvers,
} from "./files/module";
import {
  guestlistMutationResolvers,
  guestlistQueryResolvers,
  guestlistTypeResolvers,
} from "./guestlists/module";
import {
  invitationMutationResolvers,
  invitationQueryResolvers,
  invitationTypeResolvers,
} from "./invitations/module";
import {
  itemMutationResolvers,
  itemQueryResolvers,
  itemTypeResolvers,
} from "./items/module";
import {
  orderMutationResolvers,
  orderQueryResolvers,
  orderTypeResolvers,
} from "./orders/module";
import {
  partnerMutationResolvers,
  partnerQueryResolvers,
  partnerTypeResolvers,
} from "./partners/module";
import {
  templateMutationResolvers,
  templateQueryResolvers,
  templateTypeResolvers,
} from "./templates/module";
import {
  userMutationResolvers,
  userQueryResolvers,
  userTypeResolvers,
} from "./users/module";
import {
  workspaceMutationResolvers,
  workspaceQueryResolvers,
  workspaceTypeResolvers,
} from "./workspaces/module";

export const resolvers = {
  Query: {
    ...authQueryResolvers,
    ...userQueryResolvers,
    ...workspaceQueryResolvers,
    ...invitationQueryResolvers,
    ...emailQueryResolvers,
    ...eventQueryResolvers,
    ...guestlistQueryResolvers,
    ...itemQueryResolvers,
    ...fileQueryResolvers,
    ...activityQueryResolvers,
    ...attendeeQueryResolvers,
    ...orderQueryResolvers,
    ...partnerQueryResolvers,
    ...templateQueryResolvers,
    ...billingQueryResolvers,
  },
  Mutation: {
    ...authMutationResolvers,
    ...userMutationResolvers,
    ...workspaceMutationResolvers,
    ...invitationMutationResolvers,
    ...emailMutationResolvers,
    ...eventMutationResolvers,
    ...guestlistMutationResolvers,
    ...itemMutationResolvers,
    ...fileMutationResolvers,
    ...attendeeMutationResolvers,
    ...orderMutationResolvers,
    ...partnerMutationResolvers,
    ...templateMutationResolvers,
    ...billingMutationResolvers,
  },
  Subscription: {},
  ...workspaceTypeResolvers,
  ...invitationTypeResolvers,
  ...eventTypeResolvers,
  ...guestlistTypeResolvers,
  ...itemTypeResolvers,
  ...fileTypeResolvers,
  ...userTypeResolvers,
  ...activityTypeResolvers,
  ...attendeeTypeResolvers,
  ...orderTypeResolvers,
  ...partnerTypeResolvers,
  ...templateTypeResolvers,
} satisfies Resolvers;
