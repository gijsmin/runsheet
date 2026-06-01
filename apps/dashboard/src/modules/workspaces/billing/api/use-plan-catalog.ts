import { useQuery } from "urql";
import { PlanCatalogQuery } from "@/graphql/queries/plan-catalog";
import { extractAppError } from "@/lib/app-error";
import type { ResultOf } from "@/lib/graphql";

export type PlanCatalogEntry = ResultOf<
  typeof PlanCatalogQuery
>["planCatalog"][number];

export const usePlanCatalog = () => {
  const [{ data, error, fetching }, refetch] = useQuery({
    query: PlanCatalogQuery,
  });

  return {
    plans: data?.planCatalog ?? null,
    error: extractAppError(error),
    fetching,
    refetch,
  };
};
