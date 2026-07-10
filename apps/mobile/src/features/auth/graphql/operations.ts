import { graphql } from "@/graphql";

export const MobileUserFields = graphql(`
  fragment MobileUserFields on User {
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

export const MobileWorkspaceMembership = graphql(`
  fragment MobileWorkspaceMembership on WorkspaceMembership {
    id
    status
    workspace {
      id
      name
      slug
      deactivatedAt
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

const MobileAppBootstrapDocument = graphql(
  `
  query MobileAppBootstrap {
    me {
      ...MobileUserFields
    }
    myWorkspaces {
      ...MobileWorkspaceMembership
    }
  }
`,
  [MobileUserFields, MobileWorkspaceMembership],
);

export const MobileAppBootstrap = graphql.persisted<
  typeof MobileAppBootstrapDocument
>("MobileAppBootstrap", MobileAppBootstrapDocument);

const MobileRequestPasswordResetDocument = graphql(`
  mutation MobileRequestPasswordReset($input: RequestPasswordResetInput!) {
    requestPasswordReset(input: $input) {
      success
    }
  }
`);

export const MobileRequestPasswordReset = graphql.persisted<
  typeof MobileRequestPasswordResetDocument
>("MobileRequestPasswordReset", MobileRequestPasswordResetDocument);

const MobileResetPasswordDocument = graphql(`
  mutation MobileResetPassword($input: ResetPasswordInput!) {
    resetPassword(input: $input) {
      success
    }
  }
`);

export const MobileResetPassword = graphql.persisted<
  typeof MobileResetPasswordDocument
>("MobileResetPassword", MobileResetPasswordDocument);
