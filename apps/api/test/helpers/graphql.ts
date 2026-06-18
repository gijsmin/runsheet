import { randomUUID } from "node:crypto";
import { users } from "@runsheet/database";
import { eq } from "drizzle-orm";
import { expect } from "vitest";
import { TEST_FIXTURE_PASSWORD } from "@/modules/auth/helpers/password";
import type { TestApp } from "./app";

export interface GraphQLBody<T> {
  data?: T;
  errors?: Array<{
    message: string;
    extensions?: {
      code?: string;
      path?: string[];
      details?: { code?: string } & Record<string, unknown>;
    };
  }>;
}

/**
 * Header bag forwarded by `registerGraphQLUser`. Tests spread it into
 * `postGraphQL({ headers })`. Carries the `rs_csrf` cookie plus a matching
 * `x-csrf-token` header so authenticated requests pass the CSRF preHandler once
 * it flips to enforce mode (harmless in the current report-only mode).
 */
export type AuthHeaders = { cookie: string; "x-csrf-token": string };

interface InjectResponse<T> {
  body: GraphQLBody<T>;
  setCookie: string[];
}

/**
 * Posts a GraphQL operation and returns the parsed body. For more control (e.g. inspecting Set-Cookie headers), use `injectGraphQL`.
 * @param args - app, query, variables, headers, and remoteAddress (for auth rate-limiting) to use in the request
 * @returns the parsed GraphQL response body
 */
export const postGraphQL = async <T>(args: {
  app: TestApp["app"];
  query: string;
  variables?: Record<string, unknown>;
  headers?: Record<string, string>;
  remoteAddress?: string;
}): Promise<GraphQLBody<T>> => {
  const { body } = await injectGraphQL<T>(args);
  return body;
};

/** Asserts a GraphQL response has no errors and prints them on failure. */
export const expectNoGraphQLErrors = (body: GraphQLBody<unknown>): void => {
  expect(body.errors, JSON.stringify(body.errors)).toBeUndefined();
};

/** Posts a GraphQL operation and returns both the body and Set-Cookie headers. */
export const injectGraphQL = async <T>(args: {
  app: TestApp["app"];
  query: string;
  variables?: Record<string, unknown>;
  headers?: Record<string, string>;
  /** Override Fastify's `req.ip`. Defaults to a fresh synthetic 10.x.x.x address so
   * each call lands in its own auth-rate-limit bucket. Pass a stable value to share
   * a bucket across calls (e.g. when asserting rate-limit behavior). */
  remoteAddress?: string;
}): Promise<InjectResponse<T>> => {
  const remoteAddress = args.remoteAddress ?? nextSyntheticIp();
  const res = await args.app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json", ...args.headers },
    payload: JSON.stringify({
      query: args.query,
      variables: args.variables,
    }),
    remoteAddress,
  });
  return {
    body: res.json() as GraphQLBody<T>,
    setCookie: normalizeSetCookie(res.headers["set-cookie"]),
  };
};

const normalizeSetCookie = (value: string | string[] | undefined): string[] => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return [value];
  return [];
};

/** Returns the `name=value` pair (no attributes) for the named cookie, or null. */
const extractSetCookie = (setCookie: string[], name: string): string | null => {
  for (const line of setCookie) {
    if (line.startsWith(`${name}=`)) {
      const [pair] = line.split(";");
      return pair ?? null;
    }
  }
  return null;
};

const ME_QUERY = /* GraphQL */ `
  query Me {
    me { id }
  }
`;

const REGISTER_MUTATION = /* GraphQL */ `
  mutation R($input: RegisterInput!) {
    register(input: $input) { success }
  }
`;

/**
 * Process-unique counter used to mint synthetic IPs for `registerGraphQLUser`,
 * so each call lands in its own auth rate-limit bucket.
 */
let registerCallCounter = 0;

/** Returns the next 10.x.x.x synthetic IP for an auth-mutation call. */
export const nextSyntheticIp = (): string => {
  registerCallCounter += 1;
  const a = Math.floor(registerCallCounter / (256 * 256)) % 256;
  const b = Math.floor(registerCallCounter / 256) % 256;
  const c = registerCallCounter % 256;
  return `10.${a}.${b}.${c}`;
};

/** Marks a user's email verified by address so they can pass the sign-in verification gate. */
export const markEmailVerified = async (
  testApp: TestApp,
  email: string,
): Promise<void> => {
  await testApp
    .getDb()
    .update(users)
    .set({ emailVerifiedAt: new Date() })
    .where(eq(users.email, email.toLowerCase()));
};

/** Registers a unique test user and returns its id plus a cookie auth header to thread into subsequent requests. */
export const registerGraphQLUser = async (
  app: TestApp["app"],
): Promise<{ id: string; auth: AuthHeaders }> => {
  const input = {
    email: `t-${randomUUID()}@example.com`,
    password: TEST_FIXTURE_PASSWORD,
    firstName: "Tester",
  };
  const remoteAddress = nextSyntheticIp();
  const { body, setCookie } = await injectGraphQL<{
    register: { success: boolean };
  }>({
    app,
    query: REGISTER_MUTATION,
    variables: { input },
    remoteAddress,
  });
  expectNoGraphQLErrors(body);
  if (!body.data?.register.success) {
    throw new Error("registerGraphQLUser failed");
  }
  const access = extractSetCookie(setCookie, "rs_access");
  const refresh = extractSetCookie(setCookie, "rs_refresh");
  const csrf = extractSetCookie(setCookie, "rs_csrf");
  if (!access || !refresh || !csrf) {
    throw new Error("registerGraphQLUser did not receive auth cookies");
  }
  const auth: AuthHeaders = {
    cookie: `${access}; ${refresh}; ${csrf}`,
    "x-csrf-token": csrf.slice(csrf.indexOf("=") + 1),
  };

  const idBody = await postGraphQL<{ me: { id: string } }>({
    app,
    query: ME_QUERY,
    headers: auth,
  });
  expectNoGraphQLErrors(idBody);
  const id = idBody.data?.me.id;
  if (!id) throw new Error("registerGraphQLUser could not resolve user id");
  return { id, auth };
};

const CREATE_WORKSPACE = /* GraphQL */ `
  mutation CW($input: CreateWorkspaceInput!) {
    createWorkspace(input: $input) { id name slug }
  }
`;

export type GraphQLWorkspaceRecord = {
  id: string;
  name: string;
  slug: string;
};

export type CreateGraphQLWorkspaceInput = {
  name?: string;
  slug?: string;
};

/** Creates a workspace via GraphQL and returns the workspace fields most integration tests assert against. */
export const postCreateGraphQLWorkspace = (
  app: TestApp["app"],
  auth: AuthHeaders,
  input: CreateGraphQLWorkspaceInput = {},
): Promise<GraphQLBody<{ createWorkspace: GraphQLWorkspaceRecord }>> =>
  postGraphQL<{ createWorkspace: GraphQLWorkspaceRecord }>({
    app,
    query: CREATE_WORKSPACE,
    variables: { input: { ...input, name: input.name ?? "Acme" } },
    headers: auth,
  });

/** Creates a workspace via GraphQL and returns the workspace fields most integration tests assert against. */
export const createGraphQLWorkspaceRecord = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  input: CreateGraphQLWorkspaceInput = {},
): Promise<GraphQLWorkspaceRecord> => {
  const body = await postCreateGraphQLWorkspace(app, auth, input);
  expectNoGraphQLErrors(body);
  const workspace = body.data?.createWorkspace;
  if (!workspace) throw new Error("createGraphQLWorkspaceRecord failed");
  return workspace;
};

/** Creates a workspace via GraphQL and returns its id. */
export const createGraphQLWorkspace = async (
  app: TestApp["app"],
  auth: AuthHeaders,
  name = "Acme",
): Promise<string> => {
  return (await createGraphQLWorkspaceRecord(app, auth, { name })).id;
};

/** Asserts the first GraphQL error has the expected extension code. */
export const expectGraphQLErrorCode = (
  body: GraphQLBody<unknown>,
  code: string,
): void => {
  expect(body.errors?.[0]?.extensions?.code).toBe(code);
};

/**
 * Asserts the first GraphQL error exposes the stable `details.code` sub-code.
 * `details` is masked in production unless the throw sets `exposeDetails: true`,
 * so this also proves the sub-code survives masking (the test harness runs with
 * `isDev = false`, matching production).
 */
export const expectGraphQLErrorDetailCode = (
  body: GraphQLBody<unknown>,
  detailCode: string,
): void => {
  expect(body.errors?.[0]?.extensions?.details?.code).toBe(detailCode);
};
