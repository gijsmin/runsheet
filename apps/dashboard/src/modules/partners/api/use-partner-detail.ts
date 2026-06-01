import { useQuery } from "urql";
import { PartnerDetailQuery } from "@/graphql/queries/partner-detail";
import type { ResultOf } from "@/lib/graphql";

export type PartnerDetailRecord = NonNullable<
  ResultOf<typeof PartnerDetailQuery>["partner"]
>;

/**
 * Loads a single partner's drawer detail. Pauses when no partner is selected or
 * the viewer lacks `partner.view` (caller passes `pause` from `canViewPartners`).
 */
export const usePartnerDetail = ({
  partnerId,
  pause,
}: {
  partnerId: string | null;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: PartnerDetailQuery,
    variables: { id: partnerId ?? "" },
    pause: pause === true || !partnerId,
  });

  return {
    partner: result.data?.partner ?? null,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
