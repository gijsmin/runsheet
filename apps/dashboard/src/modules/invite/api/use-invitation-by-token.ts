import { useQuery } from "urql";
import { InvitationByTokenQuery } from "@/graphql/queries/invitation-by-token";

/** Fetches the public invitation preview for a raw invitation token. */
export const useInvitationByToken = (token: string | null | undefined) => {
  const normalizedToken = token ?? "";
  const [result, refetch] = useQuery({
    query: InvitationByTokenQuery,
    variables: { token: normalizedToken },
    pause: normalizedToken.length === 0,
    requestPolicy: "network-only",
  });

  return {
    fetching: result.fetching,
    error: result.error,
    invitation: result.data?.invitationByToken ?? null,
    refetch,
  };
};
