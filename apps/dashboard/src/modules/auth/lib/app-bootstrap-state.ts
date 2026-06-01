import type { CombinedError } from "urql";
import type { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import type { AppError } from "@/lib/app-error";
import {
  extractAppError,
  hasUnauthenticatedGraphQLError,
} from "@/lib/app-error";
import type { ResultOf } from "@/lib/graphql";

type Bootstrap = ResultOf<typeof AppBootstrapQuery>;
type Me = NonNullable<Bootstrap["me"]>;
type Memberships = Bootstrap["myWorkspaces"];

export type AppBootstrapResult = {
  data?: Bootstrap | null | undefined;
  error?: CombinedError | undefined;
  fetching: boolean;
};

export type AppBootstrapState =
  | { status: "loading" }
  | {
      status: "authenticated";
      me: Me;
      memberships: Memberships;
    }
  | { status: "unauthenticated" }
  | { status: "error"; error: AppError };

/** Derives the app auth state from the canonical bootstrap query result. */
export const getAppBootstrapState = ({
  data,
  error,
  fetching,
}: AppBootstrapResult): AppBootstrapState => {
  const unauthenticated = hasUnauthenticatedGraphQLError(error);
  if (fetching && !data && !unauthenticated) return { status: "loading" };
  if (unauthenticated) return { status: "unauthenticated" };
  if (!data?.me) {
    const appError = extractAppError(error);
    return appError
      ? { status: "error", error: appError }
      : { status: "unauthenticated" };
  }
  return {
    status: "authenticated",
    me: data.me,
    memberships: data.myWorkspaces,
  };
};
