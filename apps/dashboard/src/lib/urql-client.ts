// Canonical urql client for the dashboard.
//
// Auth model: HttpOnly access + refresh cookies, set by the API. The client
// never reads tokens. `credentials: "include"` carries them on every request.
// `authExchange` calls `POST /auth/refresh` on `UNAUTHENTICATED` and retries
// the failing operation. On refresh failure the API clears both cookies and
// the operation surfaces UNAUTHENTICATED to the caller.
//
// Logging rules (do not violate):
// - Never log the full operation response. GraphQL payloads may include signed
//   `File.url` values (once spec 0004 ships) that must never reach console,
//   network panels we filter ourselves, analytics, or `localStorage`.
//
import { authExchange } from "@urql/exchange-auth";
import { cacheExchange } from "@urql/exchange-graphcache";
import { type Client, createClient, fetchExchange } from "urql";
import { hasAuthRecoveryGraphQLError } from "@/lib/app-error";
import {
  addCsrfHeaderToOperation,
  readCsrfCookieFromDocument,
} from "@/lib/csrf";
import { graphqlUrl, refreshUrl } from "@/lib/env";
import { GRAPHQL_CACHE_KEYS, GRAPHQL_CACHE_UPDATES } from "@/lib/graphql-cache";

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
        didAuthError: hasAuthRecoveryGraphQLError,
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
