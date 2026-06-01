import type { Client } from "urql";
import { MyActiveSessionsQuery } from "@/graphql/queries/my-active-sessions";

type SessionRefetchClient = Pick<Client, "query">;

/** Shared network-only refetch after session revocation mutations. */
export const refetchMyActiveSessions = (client: SessionRefetchClient) =>
  client
    .query(MyActiveSessionsQuery, {}, { requestPolicy: "network-only" })
    .toPromise();
