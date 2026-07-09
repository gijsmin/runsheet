import { useCallback } from "react";
import { useMutation } from "urql";
import {
  RegenerateOrderAccessKeyMutation,
  ResendOrderInviteMutation,
  RevealOrderPortalLinkMutation,
  RevokeOrderPortalMutation,
} from "@/graphql/mutations/order-portal";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Portal management actions (order.portal.manage; spec 0032).
 *
 * `revealPortalLink` resolves the one-time portal URL. The URL carries the
 * bearer access key: callers must hand it straight to the clipboard and never
 * write it to component state, any cache, or persistent storage.
 */
export const useOrderPortalActions = () => {
  const [, regenerate] = useMutation(RegenerateOrderAccessKeyMutation);
  const [, revoke] = useMutation(RevokeOrderPortalMutation);
  const [, reveal] = useMutation(RevealOrderPortalLinkMutation);
  const [, resend] = useMutation(ResendOrderInviteMutation);

  return {
    regenerateAccessKey: useCallback(
      (orderId: string) =>
        regenerate({ orderId }).then(
          unwrapMutationPayload((data) => data?.regenerateOrderAccessKey),
        ),
      [regenerate],
    ),
    revokePortal: useCallback(
      (orderId: string) =>
        revoke({ orderId }).then(
          unwrapMutationPayload((data) => data?.revokeOrderPortal),
        ),
      [revoke],
    ),
    revealPortalLink: useCallback(
      (orderId: string) =>
        reveal({ orderId }).then(
          unwrapMutationPayload(
            (data) => data?.revealOrderPortalLink?.portalUrl,
          ),
        ),
      [reveal],
    ),
    resendInvite: useCallback(
      (orderId: string, orderContactId: string) =>
        resend({ orderId, orderContactId }).then(
          unwrapMutationPayload((data) => data?.resendOrderInvite),
        ),
      [resend],
    ),
  };
};
