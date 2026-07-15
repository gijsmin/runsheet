import { authExchange } from "@urql/exchange-auth";
import { persistedExchange } from "@urql/exchange-persisted";
import type { Client } from "urql";
import { cacheExchange, createClient, fetchExchange } from "urql";
import {
  getAccessToken,
  isAccessTokenExpired,
  refreshSession,
} from "@/auth/session-store";
import { hasUnauthenticatedGraphQLError } from "@/lib/app-error";
import { env } from "@/lib/env";

type TadaPersistedDocumentNode = {
  documentId?: string;
};

let authLostHandler: (() => void) | null = null;

/** Registered once by the auth provider; invoked when a refresh is server-rejected mid-request. */
export const setAuthLostHandler = (handler: (() => void) | null): void => {
  authLostHandler = handler;
};

const notifyAuthLost = (): void => {
  authLostHandler?.();
};

/**
 * A server that accepts the TCP connection but never answers (crashed mid-boot,
 * stopped process, captive portal) would otherwise hang requests indefinitely —
 * hanging the splash on a cold start and never letting `apiReachable` flip to
 * offline. Aborting turns that into a normal retryable network error.
 */
const REQUEST_TIMEOUT_MS = 20_000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  init?.signal?.addEventListener("abort", () => controller.abort());
  return fetch(input, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
};

/**
 * Never log full GraphQL responses: some fields (e.g. signed File.url values)
 * are short-lived credentials. The transport itself never sees cookies —
 * mobile auth is a bearer header owned by the session store.
 */
const createMobileUrqlClient = (): Client =>
  createClient({
    url: env.graphqlUrl,
    // SQLite is the cache; GraphQL is transport only. A document-cache hit
    // here would hand the sync runners a stale page (same variables every
    // pull), silently hiding new server rows until the next full relogin.
    requestPolicy: "network-only",
    fetch: fetchWithTimeout,
    exchanges: [
      cacheExchange,
      authExchange(async (utils) => ({
        addAuthToOperation: (operation) => {
          const token = getAccessToken();
          if (!token) return operation;
          return utils.appendHeaders(operation, {
            authorization: `Bearer ${token}`,
          });
        },
        willAuthError: () => isAccessTokenExpired(),
        didAuthError: hasUnauthenticatedGraphQLError,
        refreshAuth: async () => {
          const outcome = await refreshSession();
          if (outcome === "unauthenticated") notifyAuthLost();
          // A network failure leaves the session intact; the failed operation
          // surfaces as a network error and the outbox/sync layers retry.
        },
      })),
      persistedExchange({
        enforcePersistedQueries: true,
        enableForMutation: true,
        preferGetForPersistedQueries: false,
        generateHash: async (_query, document) => {
          const { documentId } = document as TadaPersistedDocumentNode;
          if (!documentId) {
            throw new Error(
              "GraphQL operation is missing a persisted documentId — wrap it with graphql.persisted",
            );
          }
          return documentId;
        },
      }),
      fetchExchange,
    ],
    preferGetMethod: false,
  });

let client = createMobileUrqlClient();
const clientResetListeners = new Set<(next: Client) => void>();

export const getUrqlClient = (): Client => client;

/** Notifies when the client is rebuilt so the React provider can swap instances. */
export const onUrqlClientReset = (
  listener: (next: Client) => void,
): (() => void) => {
  clientResetListeners.add(listener);
  return () => clientResetListeners.delete(listener);
};

/** Rebuilds the client so no cached data crosses a login/logout/workspace switch. */
export const resetUrqlClient = (): Client => {
  client = createMobileUrqlClient();
  for (const listener of clientResetListeners) listener(client);
  return client;
};
