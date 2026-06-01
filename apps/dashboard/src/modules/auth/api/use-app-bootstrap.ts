import { useQuery } from "urql";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import {
  type AppBootstrapState,
  getAppBootstrapState,
} from "@/modules/auth/lib/app-bootstrap-state";

export type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

/** Single source of truth for client auth/app state. Returns a discriminated union so callers branch on `status` without nullability gymnastics. */
export const useAppBootstrap = (): {
  state: AppBootstrapState;
  refetch: ReturnType<typeof useQuery>[1];
} => {
  const [result, refetch] = useQuery({ query: AppBootstrapQuery });
  return { state: getAppBootstrapState(result), refetch };
};
