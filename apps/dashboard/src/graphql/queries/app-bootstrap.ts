import { UserFieldsFragment } from "@/graphql/fragments/user";
import { WorkspaceMembershipSummaryFragment } from "@/graphql/fragments/workspace-membership-summary";
import { graphql } from "@/lib/graphql";

/** Single-round-trip bootstrap query. Triggers UNAUTHENTICATED if the access cookie is missing or invalid, which authExchange resolves via /auth/refresh. */
export const AppBootstrapQuery = graphql(
  `query AppBootstrap {
    me { ...UserFields }
    myWorkspaces { ...WorkspaceMembershipSummary }
  }`,
  [UserFieldsFragment, WorkspaceMembershipSummaryFragment],
);
