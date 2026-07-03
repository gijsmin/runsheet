// Canonical urql client for the dashboard.
//
// Auth model: HttpOnly access + refresh cookies, set by the API. The client
// never reads tokens. `credentials: "include"` carries them on every request.
// `authExchange` calls `POST /auth/refresh` on `UNAUTHENTICATED` and retries
// the failing operation. On refresh failure the API clears both cookies and
// the operation surfaces UNAUTHENTICATED to the caller.
//
// Logging rules (do not violate):
// - Never log the full operation response. GraphQL payloads include signed
//   `File.url` values that must never reach console, network panels we filter
//   ourselves, analytics, or `localStorage`.
//
import { authExchange } from "@urql/exchange-auth";
import { cacheExchange } from "@urql/exchange-graphcache";
import { persistedExchange } from "@urql/exchange-persisted";
import type { TadaPersistedDocumentNode } from "gql.tada";
import { type Client, createClient, fetchExchange } from "urql";
import { hasUnauthenticatedGraphQLError } from "@/lib/app-error";
import {
  addCsrfHeaderToOperation,
  readCsrfCookieFromDocument,
} from "@/lib/csrf";
import { csrfRetryExchange } from "@/lib/csrf-retry-exchange";
import { graphqlUrl, refreshUrl } from "@/lib/env";
import { GRAPHQL_CACHE_KEYS } from "@/lib/graphql-cache/keys";
import { GRAPHQL_CACHE_UPDATES } from "@/lib/graphql-cache/updates";

type AuthLostHandler = () => void;

let authLostHandler: AuthLostHandler | null = null;

const notifyAuthLost = (): void => {
  authLostHandler?.();
};

export const setAuthLostHandler = (
  handler: AuthLostHandler | null,
): (() => void) => {
  authLostHandler = handler;
  return () => {
    if (authLostHandler === handler) {
      authLostHandler = null;
    }
  };
};

export const createDashboardUrqlClient = (): Client =>
  createClient({
    url: graphqlUrl,
    // Cache-first is the app-wide default: automatic reads use cached results
    // and only hit the network on a cache miss. Manual refreshes and
    // post-mutation lifecycle refreshes opt into `network-only` at the callsite.
    requestPolicy: "cache-first",
    exchanges: [
      cacheExchange({
        keys: GRAPHQL_CACHE_KEYS,
        updates: GRAPHQL_CACHE_UPDATES,
      }),
      authExchange(async () => ({
        addAuthToOperation: (operation) =>
          addCsrfHeaderToOperation(operation, readCsrfCookieFromDocument()),
        willAuthError: () => false,
        // Session recovery only. CSRF 403s are handled by csrfRetryExchange so
        // a missing/stale token never triggers /auth/refresh or sign-out.
        didAuthError: hasUnauthenticatedGraphQLError,
        refreshAuth: async () => {
          try {
            const res = await fetch(refreshUrl, {
              method: "POST",
              credentials: "include",
            });
            if (!res.ok) notifyAuthLost();
          } catch {
            notifyAuthLost();
          }
        },
      })),
      // Below authExchange so it sees fetch results first; re-bootstraps the
      // CSRF token and replays once on CSRF_VALIDATION_FAILED.
      csrfRetryExchange,
      // Send only the persisted documentId (the operation name), never the query
      // text: the API allowlists these ids and, in production, rejects anything
      // not in the generated manifest. Every operation is a gql.tada persisted
      // document, so it always carries a documentId; the runtime AST is retained
      // for graphcache. Placed last so it transforms the outgoing request just
      // before fetch.
      persistedExchange({
        enforcePersistedQueries: true,
        enableForMutation: true,
        preferGetForPersistedQueries: false,
        generateHash: async (_query, document) => {
          const { documentId } = document as TadaPersistedDocumentNode;
          if (!documentId) {
            throw new Error(
              "urql received a non-persisted GraphQL operation (missing documentId)",
            );
          }
          return documentId;
        },
      }),
      fetchExchange,
    ],
    // POST every operation (queries + mutations). urql defaults to this; setting
    // it explicitly so a future change can't silently move queries to GET.
    preferGetMethod: false,
    fetchOptions: () => ({
      credentials: "include",
    }),
  });

/** Active urql client used by providers and route loader helpers. */
export let urqlClient = createDashboardUrqlClient();

export const resetUrqlClient = (): Client => {
  urqlClient = createDashboardUrqlClient();
  return urqlClient;
};
