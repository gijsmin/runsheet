import { OrderDetailFieldsFragment } from "@/graphql/fragments/order-detail";
import { graphql } from "@/lib/graphql";

/** Portal management mutations (spec 0032), all gated by order.portal.manage. */
const RegenerateOrderAccessKeyMutationDocument = graphql(
  `
    mutation RegenerateOrderAccessKey($orderId: ID!) {
      regenerateOrderAccessKey(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const RegenerateOrderAccessKeyMutation = graphql.persisted<
  typeof RegenerateOrderAccessKeyMutationDocument
>("RegenerateOrderAccessKey", RegenerateOrderAccessKeyMutationDocument);

const RevokeOrderPortalMutationDocument = graphql(
  `
    mutation RevokeOrderPortal($orderId: ID!) {
      revokeOrderPortal(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const RevokeOrderPortalMutation = graphql.persisted<
  typeof RevokeOrderPortalMutationDocument
>("RevokeOrderPortal", RevokeOrderPortalMutationDocument);

/**
 * One-time portal-link reveal. The returned URL carries the bearer access key:
 * it must be copied straight from this response and never written to any
 * cache, store, or fragment reused elsewhere (spec 0032 §Token/Code Handling).
 */
const RevealOrderPortalLinkMutationDocument = graphql(`
  mutation RevealOrderPortalLink($orderId: ID!) {
    revealOrderPortalLink(orderId: $orderId) {
      portalUrl
    }
  }
`);

export const RevealOrderPortalLinkMutation = graphql.persisted<
  typeof RevealOrderPortalLinkMutationDocument
>("RevealOrderPortalLink", RevealOrderPortalLinkMutationDocument);

const ResendOrderInviteMutationDocument = graphql(
  `
    mutation ResendOrderInvite($orderId: ID!, $orderContactId: ID!) {
      resendOrderInvite(orderId: $orderId, orderContactId: $orderContactId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const ResendOrderInviteMutation = graphql.persisted<
  typeof ResendOrderInviteMutationDocument
>("ResendOrderInvite", ResendOrderInviteMutationDocument);
