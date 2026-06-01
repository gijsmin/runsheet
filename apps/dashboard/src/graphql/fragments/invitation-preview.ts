import { graphql } from "@/lib/graphql";

export const InvitationPreviewFragment = graphql(`
  fragment InvitationPreview on WorkspaceInvitationPreview {
    id
    email
    expiresAt
    status
    workspace {
      id
      name
      slug
    }
    role {
      id
      name
      scope
      isSystem
    }
    invitedBy {
      id
      firstName
      lastName
    }
  }
`);
