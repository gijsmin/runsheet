import { graphql } from "@/graphql";

/**
 * Naming: persisted documentIds are operation names and must be unique across
 * the merged dashboard + mobile manifest. Operations whose shape matches the
 * dashboard document exactly reuse its name (the merge dedupes identical
 * documents); operations with mobile-specific selections get their own
 * descriptive names.
 */

const SessionUser = graphql(`
  fragment SessionUser on User {
    id
    email
    firstName
    lastName
    avatar {
      id
      url
    }
  }
`);

const SessionWorkspaceMembership = graphql(`
  fragment SessionWorkspaceMembership on WorkspaceMembership {
    id
    status
    workspace {
      id
      name
      slug
      deactivatedAt
      eventCount
      logo {
        id
        url
      }
    }
    role {
      key
      name
    }
  }
`);

// includeRemoved: revoked memberships stay listed as "Access removed" rows
// beside their locally cached data (the workspace-selection design).
const SessionBootstrapDocument = graphql(
  `
  query SessionBootstrap {
    me {
      ...SessionUser
    }
    myWorkspaces(includeRemoved: true) {
      ...SessionWorkspaceMembership
    }
  }
`,
  [SessionUser, SessionWorkspaceMembership],
);

export const SessionBootstrap = graphql.persisted<
  typeof SessionBootstrapDocument
>("SessionBootstrap", SessionBootstrapDocument);

// Same shape as the dashboard's document — same name, deduped in the manifest.
const RequestPasswordResetDocument = graphql(`
  mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
    requestPasswordReset(input: $input) {
      success
    }
  }
`);

export const RequestPasswordReset = graphql.persisted<
  typeof RequestPasswordResetDocument
>("RequestPasswordReset", RequestPasswordResetDocument);

// Same shape as the dashboard's document — same name, deduped in the manifest.
const ResetPasswordDocument = graphql(`
  mutation ResetPassword($input: ResetPasswordInput!) {
    resetPassword(input: $input) {
      success
    }
  }
`);

export const ResetPassword = graphql.persisted<typeof ResetPasswordDocument>(
  "ResetPassword",
  ResetPasswordDocument,
);
