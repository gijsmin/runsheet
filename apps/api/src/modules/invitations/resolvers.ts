import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { workspaceInvitationPreviewFieldResolvers } from "./fields";
import { acceptWorkspaceInvitationResolver } from "./mutations/accept-workspace-invitation";
import { invitationByTokenResolver } from "./queries/invitation-by-token";

export const invitationQueryResolvers = {
  invitationByToken: invitationByTokenResolver,
} satisfies Pick<QueryResolvers, "invitationByToken">;

export const invitationMutationResolvers = {
  acceptWorkspaceInvitation: acceptWorkspaceInvitationResolver,
} satisfies Pick<MutationResolvers, "acceptWorkspaceInvitation">;

export const invitationTypeResolvers = {
  WorkspaceInvitationPreview: workspaceInvitationPreviewFieldResolvers,
} satisfies Pick<Resolvers, "WorkspaceInvitationPreview">;
