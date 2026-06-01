import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { workspaceInvitationPreviewFieldResolvers } from "./fields";
import { acceptWorkspaceInvitationResolver } from "./mutations/accept-workspace-invitation";
import { invitationByTokenResolver } from "./queries/invitation-by-token";

type InvitationQueryKey = "invitationByToken";
type InvitationMutationKey = "acceptWorkspaceInvitation";
type InvitationTypeKey = "WorkspaceInvitationPreview";

export const invitationQueryResolvers = {
  invitationByToken: invitationByTokenResolver,
} satisfies Pick<QueryResolvers, InvitationQueryKey>;

export const invitationMutationResolvers = {
  acceptWorkspaceInvitation: acceptWorkspaceInvitationResolver,
} satisfies Pick<MutationResolvers, InvitationMutationKey>;

export const invitationTypeResolvers = {
  WorkspaceInvitationPreview: workspaceInvitationPreviewFieldResolvers,
} satisfies Pick<Resolvers, InvitationTypeKey>;
