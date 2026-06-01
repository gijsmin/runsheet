import { useQuery } from "urql";
import type { PartnerRowFieldsFragment } from "@/graphql/fragments/partner-row";
import { WorkspacePartnersQuery } from "@/graphql/queries/workspace-partners";
import type { FragmentOf, VariablesOf } from "@/lib/graphql";
import type { PartnerType } from "@/modules/partners/lib/partner-types";

export type PartnerRow = FragmentOf<typeof PartnerRowFieldsFragment>;
export type PartnersFilter = VariablesOf<
  typeof WorkspacePartnersQuery
>["filter"];

// Compile-time guard: the local `PartnerType` tuple (used by the pure filtering
// + row-model helpers and the Type picker) must stay in sync with the SDL enum.
type AssertPartnerTypeMatchesSdl = [
  PartnerType extends PartnerRow["type"] ? true : never,
  PartnerRow["type"] extends PartnerType ? true : never,
];
const _assertPartnerType: AssertPartnerTypeMatchesSdl = [true, true];
void _assertPartnerType;

/**
 * Loads the workspace partner list. Pauses when no workspace is selected or the
 * viewer lacks `partner.view` (caller passes `pause` from `canViewPartners`).
 */
export const usePartners = ({
  workspaceId,
  filter,
  pause,
}: {
  workspaceId: string | null;
  filter?: PartnersFilter;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: WorkspacePartnersQuery,
    variables: { workspaceId: workspaceId ?? "", filter: filter ?? null },
    pause: pause === true || !workspaceId,
  });

  return {
    partners: result.data?.partners ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
