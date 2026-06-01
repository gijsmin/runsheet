import {
  type AnyVariables,
  makeOperation,
  type Operation,
  type OperationContext,
} from "urql";
import { csrfBootstrapUrl } from "@/lib/env";

const CSRF_COOKIE_NAME = "rs_csrf";
const CSRF_HEADER_NAME = "X-CSRF-Token";

type HeadersInput = HeadersInit | undefined;
let csrfBootstrapPromise: Promise<void> | null = null;

export const parseCsrfCookie = (cookieString: string): string | null => {
  for (const cookie of cookieString.split(";")) {
    const trimmedCookie = cookie.trim();
    if (trimmedCookie.length === 0) continue;

    const separatorIndex = trimmedCookie.indexOf("=");
    const cookieName =
      separatorIndex === -1
        ? trimmedCookie
        : trimmedCookie.slice(0, separatorIndex);

    if (cookieName !== CSRF_COOKIE_NAME) continue;

    return separatorIndex === -1 ? "" : trimmedCookie.slice(separatorIndex + 1);
  }

  return null;
};

export const readCsrfCookieFromDocument = (): string | null => {
  if (typeof document === "undefined") return null;
  return parseCsrfCookie(document.cookie);
};

export const buildCsrfHeader = (
  token: string,
): Record<typeof CSRF_HEADER_NAME, string> => ({
  [CSRF_HEADER_NAME]: token,
});

export const mergeHeaders = (
  existing: HeadersInput,
  next: HeadersInput,
): Headers => {
  const headers = new Headers(existing);
  for (const [key, value] of new Headers(next).entries()) {
    headers.set(key, value);
  }
  return headers;
};

const addCsrfHeaderToFetchOptions = (
  fetchOptions: OperationContext["fetchOptions"],
  token: string,
): OperationContext["fetchOptions"] => {
  const nextHeader = buildCsrfHeader(token);

  if (typeof fetchOptions === "function") {
    return () => {
      const resolvedFetchOptions = fetchOptions();
      return {
        ...resolvedFetchOptions,
        headers: mergeHeaders(resolvedFetchOptions?.headers, nextHeader),
      };
    };
  }

  return {
    ...(fetchOptions ?? {}),
    headers: mergeHeaders(fetchOptions?.headers, nextHeader),
  };
};

export const addCsrfHeaderToOperation = <
  Data = unknown,
  Variables extends AnyVariables = AnyVariables,
>(
  operation: Operation<Data, Variables>,
  token: string | null,
): Operation<Data, Variables> => {
  if (token === null) return operation;

  const fetchOptions = addCsrfHeaderToFetchOptions(
    operation.context.fetchOptions,
    token,
  );

  return makeOperation(operation.kind, operation, {
    ...(fetchOptions ? { fetchOptions } : {}),
  });
};

const isBrowserRuntime = (): boolean =>
  typeof window !== "undefined" &&
  typeof document !== "undefined" &&
  typeof fetch !== "undefined";

export const ensureCsrfBootstrap = async (): Promise<void> => {
  if (!isBrowserRuntime()) return;
  if (readCsrfCookieFromDocument() !== null) return;
  if (csrfBootstrapPromise) return csrfBootstrapPromise;

  csrfBootstrapPromise = fetch(csrfBootstrapUrl, {
    method: "GET",
    credentials: "include",
  })
    .then(() => undefined)
    .catch(() => {
      // Report-only rollout must not dead-end the app on transient failures.
    })
    .finally(() => {
      csrfBootstrapPromise = null;
    });

  return csrfBootstrapPromise;
};
